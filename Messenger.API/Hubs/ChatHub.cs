using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Messenger.Domain.Entities;
using Messenger.Infrastructure.Persistence;
using System.Security.Claims;

namespace Messenger.API.Hubs;

[Authorize]
public class ChatHub : Hub
{
    private readonly AppDbContext _context;

    public ChatHub(AppDbContext context)
    {
        _context = context;
    }

    private Guid GetUserId()
    {
        var userIdClaim = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.Parse(userIdClaim!);
    }

    public async Task SendMessage(Guid chatId, string text)
    {
        Console.WriteLine($"========== SENDMESSAGE CALLED ==========");
        Console.WriteLine($"📤 Отправка в чат {chatId}: {text}");

        var userId = GetUserId();
        Console.WriteLine($"👤 UserId: {userId}");

        var message = new Message
        {
            Id = Guid.NewGuid(),
            ChatId = chatId,
            SenderId = userId,
            Text = text,
            CreatedAt = DateTime.UtcNow,
            IsRead = false
        };

        _context.Messages.Add(message);
        await _context.SaveChangesAsync();
        Console.WriteLine($"✅ Сообщение сохранено в БД, ID: {message.Id}");

        await _context.Entry(message).Reference(m => m.Sender).LoadAsync();

        var groupName = $"chat_{chatId}";
        Console.WriteLine($"📢 Отправляем в группу: {groupName}");

        await Clients.Group(groupName).SendAsync("ReceiveMessage", new
        {
            id = message.Id,
            senderId = message.SenderId,
            senderUsername = message.Sender.Username,
            text = message.Text,
            createdAt = message.CreatedAt,
            isRead = message.IsRead
        });

        Console.WriteLine($"✅ Сообщение отправлено в группу {groupName}");
        Console.WriteLine($"========== SENDMESSAGE FINISHED ==========");
    }

    public async Task JoinChat(Guid chatId)
    {
        Console.WriteLine($"🔗 JoinChat вызван для чата {chatId}");
        var userId = GetUserId();
        Console.WriteLine($"👤 UserId: {userId}");

        var isMember = await _context.ChatMembers
            .AnyAsync(cm => cm.ChatId == chatId && cm.UserId == userId);

        Console.WriteLine($"✅ Пользователь является участником: {isMember}");

        if (isMember)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"chat_{chatId}");
            Console.WriteLine($"✅ Пользователь добавлен в группу chat_{chatId}");
        }
        else
        {
            Console.WriteLine($"❌ Пользователь НЕ добавлен в группу (не участник)");
        }
    }

    public async Task LeaveChat(Guid chatId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"chat_{chatId}");
    }

    public async Task Typing(Guid chatId)
    {
        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);
        if (user != null)
        {
            await Clients.Group($"chat_{chatId}").SendAsync("UserTyping", new
            {
                userId = userId,
                username = user.Username
            });
        }
    }

    public async Task MarkAsRead(Guid chatId)
    {
        var userId = GetUserId();
        var messages = await _context.Messages
            .Where(m => m.ChatId == chatId && m.SenderId != userId && !m.IsRead)
            .ToListAsync();

        if (messages.Any())
        {
            foreach (var msg in messages)
            {
                msg.IsRead = true;
            }
            await _context.SaveChangesAsync();

            await Clients.Group($"chat_{chatId}").SendAsync("MessagesRead", new { chatId = chatId });
        }
    }

    public override async Task OnConnectedAsync()
    {
        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);

        if (user != null)
        {
            user.IsOnline = true;
            user.LastSeen = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            await Clients.All.SendAsync("UserOnline", new { userId, username = user.Username });
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);

        if (user != null)
        {
            user.IsOnline = false;
            user.LastSeen = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            await Clients.All.SendAsync("UserOffline", new { userId, username = user.Username });
        }

        await base.OnDisconnectedAsync(exception);
    }
}