using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Messenger.Application.Chats.Commands;
using Messenger.Application.Chats.Common;
using Messenger.Domain.Entities;
using Messenger.Infrastructure.Persistence;
using System.Security.Claims;

namespace Messenger.API.Controllers;

[ApiController]
[Route("api/chats")]
[Authorize]
public class ChatController : ControllerBase
{
    private readonly AppDbContext _context;

    public ChatController(AppDbContext context)
    {
        _context = context;
    }

    private Guid GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.Parse(userIdClaim!);
    }

    // 1. Получить список всех чатов пользователя
    [HttpGet]
    public async Task<ActionResult<List<ChatDto>>> GetMyChats()
    {
        var userId = GetCurrentUserId();

        var chats = await _context.ChatMembers
            .Where(cm => cm.UserId == userId)
            .Include(cm => cm.Chat)
                .ThenInclude(c => c.Members)
                    .ThenInclude(m => m.User)
            .Select(cm => cm.Chat)
            .Distinct()
            .ToListAsync();

        var chatDtos = chats.Select(chat =>
        {
            var otherMember = chat.Members.FirstOrDefault(m => m.UserId != userId);
            var lastMessage = chat.Messages?.OrderByDescending(m => m.CreatedAt).FirstOrDefault();

            return new ChatDto
            {
                Id = chat.Id,
                Type = chat.Type.ToString(),
                Title = chat.Type == Domain.Enums.ChatType.Personal
                    ? otherMember?.User?.Username ?? "Чат"
                    : chat.Title ?? "Группа",
                AvatarUrl = chat.Type == Domain.Enums.ChatType.Personal
                    ? otherMember?.User?.AvatarUrl
                    : null,
                LastMessageText = lastMessage?.Text,
                LastMessageTime = lastMessage?.CreatedAt,
                UnreadCount = 0
            };
        }).ToList();

        return Ok(chatDtos);
    }

    // 2. Получить историю сообщений в чате
    [HttpGet("{chatId}/messages")]
    public async Task<ActionResult<List<MessageDto>>> GetMessages(Guid chatId)
    {
        var userId = GetCurrentUserId();

        var isMember = await _context.ChatMembers
            .AnyAsync(cm => cm.ChatId == chatId && cm.UserId == userId);

        if (!isMember)
            return Forbid("Вы не являетесь участником этого чата.");

        var messages = await _context.Messages
            .Where(m => m.ChatId == chatId)
            .OrderBy(m => m.CreatedAt)
            .Include(m => m.Sender)
            .Select(m => new MessageDto
            {
                Id = m.Id,
                SenderId = m.SenderId,
                SenderUsername = m.Sender.Username,
                Text = m.Text,
                CreatedAt = m.CreatedAt,
                IsRead = m.IsRead
            })
            .ToListAsync();

        return Ok(messages);
    }

    // 3. Создать личный чат
    [HttpPost("personal/{otherUserId}")]
    public async Task<ActionResult<ChatDto>> CreatePersonalChat(Guid otherUserId)
    {
        var userId = GetCurrentUserId();

        var existingChat = await _context.ChatMembers
            .Where(cm => cm.UserId == userId)
            .Select(cm => cm.Chat)
            .Where(c => c.Type == Domain.Enums.ChatType.Personal)
            .Where(c => c.Members.Any(m => m.UserId == otherUserId))
            .FirstOrDefaultAsync();

        if (existingChat != null)
        {
            return Ok(new ChatDto { Id = existingChat.Id, Title = "Existing chat" });
        }

        var chat = new Chat
        {
            Id = Guid.NewGuid(),
            Type = Domain.Enums.ChatType.Personal,
            CreatedAt = DateTime.UtcNow,
            Members = new List<ChatMember>
            {
                new() { UserId = userId, Role = Domain.Enums.ChatRole.Member, JoinedAt = DateTime.UtcNow },
                new() { UserId = otherUserId, Role = Domain.Enums.ChatRole.Member, JoinedAt = DateTime.UtcNow }
            }
        };

        _context.Chats.Add(chat);
        await _context.SaveChangesAsync();

        return Ok(new ChatDto { Id = chat.Id, Title = "New personal chat created" });
    }

    // 4. Отправить сообщение в чат
    [HttpPost("{chatId}/messages")]
    public async Task<ActionResult<MessageDto>> SendMessage(Guid chatId, [FromBody] SendMessageCommand command)
    {
        var userId = GetCurrentUserId();

        var isMember = await _context.ChatMembers
            .AnyAsync(cm => cm.ChatId == chatId && cm.UserId == userId);

        if (!isMember)
            return Forbid("Вы не являетесь участником этого чата.");

        var message = new Message
        {
            Id = Guid.NewGuid(),
            ChatId = chatId,
            SenderId = userId,
            Text = command.Text,
            CreatedAt = DateTime.UtcNow,
            IsRead = false
        };

        _context.Messages.Add(message);
        await _context.SaveChangesAsync();

        await _context.Entry(message).Reference(m => m.Sender).LoadAsync();

        return Ok(new MessageDto
        {
            Id = message.Id,
            SenderId = message.SenderId,
            SenderUsername = message.Sender.Username,
            Text = message.Text,
            CreatedAt = message.CreatedAt,
            IsRead = message.IsRead
        });
    }

    // 5. Получить список пользователей для поиска
    [HttpGet("users")]
    public async Task<ActionResult<List<UserDto>>> GetUsers()
    {
        var userId = GetCurrentUserId();

        var users = await _context.Users
            .Where(u => u.Id != userId)
            .Select(u => new UserDto
            {
                Id = u.Id,
                Username = u.Username,
                AvatarUrl = u.AvatarUrl,
                IsOnline = u.IsOnline
            })
            .ToListAsync();

        return Ok(users);
    }

    // 6. Удалить чат
    [HttpDelete("{chatId}")]
    public async Task<IActionResult> DeleteChat(Guid chatId)
    {
        var userId = GetCurrentUserId();
        var chat = await _context.Chats
            .Include(c => c.Members)
            .FirstOrDefaultAsync(c => c.Id == chatId);

        if (chat == null) return NotFound();
        if (!chat.Members.Any(m => m.UserId == userId)) return Forbid();

        _context.Chats.Remove(chat);
        await _context.SaveChangesAsync();
        return Ok();
    }

    // 7. Редактировать сообщение
    [HttpPut("/api/messages/{messageId}")]
    public async Task<IActionResult> EditMessage(Guid messageId, [FromBody] EditMessageCommand command)
    {
        var userId = GetCurrentUserId();
        var message = await _context.Messages.FindAsync(messageId);
        if (message == null) return NotFound();
        if (message.SenderId != userId) return Forbid();

        message.Text = command.Text;
        await _context.SaveChangesAsync();
        return Ok();
    }

    // 8. Удалить сообщение
    [HttpDelete("/api/messages/{messageId}")]
    public async Task<IActionResult> DeleteMessage(Guid messageId)
    {
        var userId = GetCurrentUserId();
        var message = await _context.Messages.FindAsync(messageId);
        if (message == null) return NotFound();
        if (message.SenderId != userId) return Forbid();

        _context.Messages.Remove(message);
        await _context.SaveChangesAsync();
        return Ok();
    }

    // 9. Отметить как прочитанное
    [HttpPost("{chatId}/read")]
    public async Task<IActionResult> MarkAsRead(Guid chatId)
    {
        var userId = GetCurrentUserId();
        var messages = await _context.Messages
            .Where(m => m.ChatId == chatId && m.SenderId != userId && !m.IsRead)
            .ToListAsync();

        foreach (var msg in messages) msg.IsRead = true;
        await _context.SaveChangesAsync();
        return Ok();
    }
}