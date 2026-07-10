using System;
using System.Collections.Generic;

namespace Messenger.Application.Chats.Common;

public class ChatDto
{
    public Guid Id { get; set; }
    public string? Title { get; set; }
    public string Type { get; set; } = string.Empty;
    public string? AvatarUrl { get; set; }
    public string? LastMessageText { get; set; }
    public DateTime? LastMessageTime { get; set; }
    public int UnreadCount { get; set; }
}
