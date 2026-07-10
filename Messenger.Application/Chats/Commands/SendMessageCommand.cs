using System;

namespace Messenger.Application.Chats.Commands;

public class SendMessageCommand
{
    public Guid ChatId { get; set; }
    public string Text { get; set; } = string.Empty;
}
