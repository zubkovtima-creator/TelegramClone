using System;
using System.Collections.Generic;
using Messenger.Domain.Enums;

namespace Messenger.Domain.Entities;

public class Chat
{
    public Guid Id { get; set; }
    public string? Title { get; set; }
    public ChatType Type { get; set; }
    public DateTime CreatedAt { get; set; }

    public ICollection<ChatMember> Members { get; set; } = new List<ChatMember>();
    public ICollection<Message> Messages { get; set; } = new List<Message>();
}