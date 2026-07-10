using Microsoft.EntityFrameworkCore;
using Messenger.Domain.Entities;

namespace Messenger.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Chat> Chats => Set<Chat>();
    public DbSet<ChatMember> ChatMembers => Set<ChatMember>();
    public DbSet<Message> Messages => Set<Message>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.Id);
            entity.HasIndex(u => u.Username).IsUnique();
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.Username).HasMaxLength(50).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(150).IsRequired();
            entity.Property(u => u.PasswordHash).IsRequired();
            entity.Property(u => u.AvatarUrl).HasMaxLength(500);
            entity.Property(u => u.LastSeen).HasDefaultValueSql("NOW()");
        });

        modelBuilder.Entity<Chat>(entity =>
        {
            entity.HasKey(c => c.Id);
            entity.Property(c => c.Title).HasMaxLength(100);
            entity.Property(c => c.Type).HasConversion<int>().IsRequired();
            entity.Property(c => c.CreatedAt).HasDefaultValueSql("NOW()");
        });

        modelBuilder.Entity<ChatMember>(entity =>
        {
            entity.HasKey(cm => new { cm.UserId, cm.ChatId });
            entity.Property(cm => cm.Role).HasConversion<int>().IsRequired();
            entity.Property(cm => cm.JoinedAt).HasDefaultValueSql("NOW()");

            entity.HasOne(cm => cm.User).WithMany(u => u.ChatMembers).HasForeignKey(cm => cm.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(cm => cm.Chat).WithMany(c => c.Members).HasForeignKey(cm => cm.ChatId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Message>(entity =>
        {
            entity.HasKey(m => m.Id);
            entity.Property(m => m.Text).IsRequired();
            entity.Property(m => m.CreatedAt).HasDefaultValueSql("NOW()");
            entity.Property(m => m.IsRead).HasDefaultValue(false);

            entity.HasOne(m => m.Sender).WithMany(u => u.Messages).HasForeignKey(m => m.SenderId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(m => m.Chat).WithMany(c => c.Messages).HasForeignKey(m => m.ChatId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}