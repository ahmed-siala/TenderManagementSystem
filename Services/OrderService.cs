using IntegratedProjectTenderPlatform.Api.Data;
using IntegratedProjectTenderPlatform.Api.DTOs.Orders;
using IntegratedProjectTenderPlatform.Api.Interfaces;
using IntegratedProjectTenderPlatform.Api.Models;
using IntegratedProjectTenderPlatform.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace IntegratedProjectTenderPlatform.Api.Services
{
    public class OrderService : IOrderService
    {
        private readonly AppDbContext _context;

        public OrderService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<OrderReadDto> CreateFromQuoteAsync(int quoteId, string? projectManagerId)
        {
            var quote = await _context.Quotes
                .FirstOrDefaultAsync(q => q.Id == quoteId);

            if (quote == null)
                throw new Exception("Quote not found");

            if (!string.Equals(quote.Status, "Accepted", StringComparison.OrdinalIgnoreCase))
                throw new Exception("Quote must be accepted before converting to order");

            var existingOrder = await _context.Orders
                .Include(o => o.AssignedProjectManager)
                .FirstOrDefaultAsync(o => o.QuoteId == quoteId);

            if (existingOrder != null)
                throw new Exception("Order already exists for this quote");

            ApplicationUser? projectManager = null;

            // If no PM is provided, assign the first available Project Manager
            if (string.IsNullOrWhiteSpace(projectManagerId))
            {
                projectManager = await _context.Users
    .FirstOrDefaultAsync(u => u.Id == "d49e02ab-44a9-4879-a3b0-91c03ebacdea");

                if (projectManager == null)
                    throw new Exception("No Project Manager found.");

                projectManagerId = projectManager.Id;
            }
            else
            {
                projectManager = await _context.Users
    .FirstOrDefaultAsync(u => u.Id == projectManagerId);

                if (projectManager == null)
                    throw new Exception("Project Manager not found.");
            }

            var order = new Order
            {
                QuoteId = quote.Id,
                OpportunityId = 0,
                Title = $"Order for {quote.CustomerName}",
                Description = quote.Notes,
                TotalAmount = quote.Total,
                Status = !string.IsNullOrWhiteSpace(projectManagerId)
                    ? OrderStatus.Assigned
                    : OrderStatus.Pending,
                AssignedProjectManagerId = projectManagerId,
                CreatedAt = DateTime.UtcNow
            };

            if (!string.IsNullOrWhiteSpace(quote.OpportunityReference) &&
                int.TryParse(quote.OpportunityReference.Replace("OPP-", ""), out var parsedId))
            {
                order.OpportunityId = parsedId;
            }

            _context.Orders.Add(order);

            quote.Status = "ConvertedToOrder";

            await _context.SaveChangesAsync();

            var createdOrder = await _context.Orders
                .Include(o => o.AssignedProjectManager)
                .FirstOrDefaultAsync(o => o.Id == order.Id);

            return MapOrderToReadDto(createdOrder!);
        }

        public async Task<List<OrderReadDto>> GetAllAsync()
        {
            var orders = await _context.Orders
                .Include(o => o.AssignedProjectManager)
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return orders.Select(MapOrderToReadDto).ToList();
        }

        public async Task<List<OrderReadDto>> GetMyOrdersAsync(string userId)
        {
            var orders = await _context.Orders
                .Include(o => o.AssignedProjectManager)
                .Where(o => o.AssignedProjectManagerId == userId)
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return orders.Select(MapOrderToReadDto).ToList();
        }

        public async Task<OrderReadDto?> GetByIdAsync(int id)
        {
            var order = await _context.Orders
                .Include(o => o.AssignedProjectManager)
                .FirstOrDefaultAsync(o => o.Id == id);

            if (order == null)
                return null;

            return MapOrderToReadDto(order);
        }

        public async Task<OrderReadDto?> AssignAsync(int orderId, string projectManagerId)
        {
            var order = await _context.Orders.FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null)
                return null;

            var projectManager = await _context.Users
     .FirstOrDefaultAsync(u => u.Id == "d49e02ab-44a9-4879-a3b0-91c03ebacdea");

            if (projectManager == null)
                throw new Exception("Project Manager not found");

            order.AssignedProjectManagerId = projectManagerId;
            order.Status = OrderStatus.Assigned;

            await _context.SaveChangesAsync();

            var updatedOrder = await _context.Orders
                .Include(o => o.AssignedProjectManager)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            return updatedOrder == null ? null : MapOrderToReadDto(updatedOrder);
        }

        private static OrderReadDto MapOrderToReadDto(Order order)
        {
            return new OrderReadDto
            {
                Id = order.Id,
                QuoteId = order.QuoteId,
                OpportunityId = order.OpportunityId,
                Title = order.Title,
                Description = order.Description,
                TotalAmount = order.TotalAmount,
                Status = order.Status.ToString(),
                AssignedProjectManagerId = order.AssignedProjectManagerId,
                AssignedProjectManagerName = order.AssignedProjectManager?.FullName ?? order.AssignedProjectManager?.UserName,
                CreatedAt = order.CreatedAt
            };
        }
    }
}