using IntegratedProjectTenderPlatform.Api.Data;
using IntegratedProjectTenderPlatform.Api.DTOs.Orders;
using IntegratedProjectTenderPlatform.Api.DTOs.Quotes;
using IntegratedProjectTenderPlatform.Api.Interfaces;
using IntegratedProjectTenderPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace IntegratedProjectTenderPlatform.Api.Services;

public class QuoteService : IQuoteService
{
    private readonly AppDbContext _db;
    private readonly IOrderService _orderService;

    private static class QuoteStatuses
    {
        public const string Draft = "Draft";
        public const string Validated = "Validated";
        public const string Sent = "Sent";
        public const string Accepted = "Accepted";
        public const string Rejected = "Rejected";
        public const string ConvertedToOrder = "ConvertedToOrder";

        public static readonly HashSet<string> All = new(StringComparer.OrdinalIgnoreCase)
        {
            Draft,
            Validated,
            Sent,
            Accepted,
            Rejected,
            ConvertedToOrder
        };
    }

    public QuoteService(AppDbContext db, IOrderService orderService)
    {
        _db = db;
        _orderService = orderService;
    }

    public async Task<IReadOnlyList<QuoteReadDto>> GetAllAsync(CancellationToken cancellationToken)
    {
        var quotes = await _db.Quotes
            .Include(q => q.Details)
            .OrderByDescending(q => q.CreatedAt)
            .ToListAsync(cancellationToken);

        return quotes.Select(MapToReadDto).ToList();
    }

    public async Task<QuoteReadDto?> GetByIdAsync(int id, CancellationToken cancellationToken)
    {
        var quote = await _db.Quotes
            .Include(q => q.Details)
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        return quote is null ? null : MapToReadDto(quote);
    }

    public async Task<QuoteReadDto> CreateAsync(CreateQuoteDto request, CancellationToken cancellationToken)
    {
        ValidateDetails(request.Details);

        var quote = new Quote
        {
            QuoteNumber = request.QuoteNumber.Trim(),
            CustomerName = request.CustomerName.Trim(),
            CustomerEmail = string.IsNullOrWhiteSpace(request.CustomerEmail) ? null : request.CustomerEmail.Trim(),
            QuoteDate = request.QuoteDate,
            ValidUntil = request.ValidUntil,
            LeadSource = string.IsNullOrWhiteSpace(request.LeadSource) ? null : request.LeadSource.Trim(),
            OpportunityReference = string.IsNullOrWhiteSpace(request.OpportunityReference) ? null : request.OpportunityReference.Trim(),
            Status = QuoteStatuses.Draft,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            TaxRate = request.TaxRate
        };

        foreach (var detail in request.Details)
        {
            var lineTotal = detail.Quantity * detail.UnitPrice;

            quote.Details.Add(new QuoteDetail
            {
                ItemCode = string.IsNullOrWhiteSpace(detail.ItemCode) ? null : detail.ItemCode.Trim(),
                Description = detail.Description.Trim(),
                Quantity = detail.Quantity,
                Unit = string.IsNullOrWhiteSpace(detail.Unit) ? null : detail.Unit.Trim(),
                UnitPrice = detail.UnitPrice,
                Total = lineTotal
            });
        }

        CalculateTotals(quote);

        _db.Quotes.Add(quote);
        await _db.SaveChangesAsync(cancellationToken);

        return MapToReadDto(quote);
    }

    public async Task<QuoteReadDto> UpdateAsync(int id, UpdateQuoteDto request, CancellationToken cancellationToken)
    {
        ValidateDetails(request.Details);

        var quote = await _db.Quotes
            .Include(q => q.Details)
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        if (quote is null)
            throw new KeyNotFoundException("Quote not found.");

        if (quote.Status == QuoteStatuses.ConvertedToOrder)
            throw new InvalidOperationException("Converted quotes cannot be updated.");

        quote.CustomerName = request.CustomerName.Trim();
        quote.CustomerEmail = string.IsNullOrWhiteSpace(request.CustomerEmail) ? null : request.CustomerEmail.Trim();
        quote.QuoteDate = request.QuoteDate;
        quote.ValidUntil = request.ValidUntil;
        quote.LeadSource = string.IsNullOrWhiteSpace(request.LeadSource) ? null : request.LeadSource.Trim();
        quote.OpportunityReference = string.IsNullOrWhiteSpace(request.OpportunityReference) ? null : request.OpportunityReference.Trim();
        quote.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();
        quote.TaxRate = request.TaxRate;

        _db.QuoteDetails.RemoveRange(quote.Details);
        quote.Details.Clear();

        foreach (var detail in request.Details)
        {
            var lineTotal = detail.Quantity * detail.UnitPrice;

            quote.Details.Add(new QuoteDetail
            {
                ItemCode = string.IsNullOrWhiteSpace(detail.ItemCode) ? null : detail.ItemCode.Trim(),
                Description = detail.Description.Trim(),
                Quantity = detail.Quantity,
                Unit = string.IsNullOrWhiteSpace(detail.Unit) ? null : detail.Unit.Trim(),
                UnitPrice = detail.UnitPrice,
                Total = lineTotal
            });
        }

        CalculateTotals(quote);

        await _db.SaveChangesAsync(cancellationToken);

        return MapToReadDto(quote);
    }

    public async Task<QuoteReadDto> ChangeStatusAsync(int id, ChangeQuoteStatusDto request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Status))
            throw new InvalidOperationException("Quote status is required.");

        var newStatus = request.Status.Trim();

        if (!QuoteStatuses.All.Contains(newStatus))
            throw new InvalidOperationException("Invalid quote status.");

        var quote = await _db.Quotes
            .Include(q => q.Details)
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        if (quote is null)
            throw new KeyNotFoundException("Quote not found.");

        if (quote.Status.Equals(newStatus, StringComparison.OrdinalIgnoreCase))
            return MapToReadDto(quote);

        if (!IsValidTransition(quote.Status, newStatus))
            throw new InvalidOperationException($"Invalid status transition from '{quote.Status}' to '{newStatus}'.");

        quote.Status = newStatus;

        await _db.SaveChangesAsync(cancellationToken);

        return MapToReadDto(quote);
    }

    public async Task<QuoteReadDto> ConvertToProjectAsync(int id, CancellationToken cancellationToken)
    {
        var quote = await _db.Quotes
            .Include(q => q.Details)
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        if (quote is null)
            throw new KeyNotFoundException("Quote not found.");

        if (!string.Equals(quote.Status, QuoteStatuses.Accepted, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Only accepted quotes can be converted to a project/order.");

        quote.Status = QuoteStatuses.ConvertedToOrder;

        await _db.SaveChangesAsync(cancellationToken);

        return MapToReadDto(quote);
    }

    public async Task<OrderReadDto> ConvertToOrderAsync(int id, CancellationToken cancellationToken)
    {
        var quote = await _db.Quotes
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        if (quote is null)
            throw new KeyNotFoundException("Quote not found.");

        if (!string.Equals(quote.Status, QuoteStatuses.Accepted, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Only accepted quotes can be converted to an order.");

        return await _orderService.CreateFromQuoteAsync(id, null);
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var quote = await _db.Quotes
            .Include(q => q.Details)
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        if (quote is null)
            throw new KeyNotFoundException("Quote not found.");

        if (quote.Status == QuoteStatuses.ConvertedToOrder)
            throw new InvalidOperationException("Converted quotes cannot be deleted.");

        _db.QuoteDetails.RemoveRange(quote.Details);
        _db.Quotes.Remove(quote);

        await _db.SaveChangesAsync(cancellationToken);
    }

    private static void ValidateDetails(List<CreateQuoteDetailDto> details)
    {
        if (details is null || details.Count == 0)
            throw new InvalidOperationException("Quote must contain at least one detail line.");

        if (details.Any(d => string.IsNullOrWhiteSpace(d.Description)))
            throw new InvalidOperationException("Each quote line must have a description.");

        if (details.Any(d => d.Quantity <= 0))
            throw new InvalidOperationException("Each quote line must have a quantity greater than zero.");

        if (details.Any(d => d.UnitPrice < 0))
            throw new InvalidOperationException("Unit price cannot be negative.");
    }

    private static void CalculateTotals(Quote quote)
    {
        foreach (var detail in quote.Details)
        {
            detail.Total = detail.Quantity * detail.UnitPrice;
        }

        quote.Subtotal = quote.Details.Sum(d => d.Total);
        quote.TaxAmount = quote.Subtotal * (quote.TaxRate / 100m);
        quote.Total = quote.Subtotal + quote.TaxAmount;
    }

    private static bool IsValidTransition(string currentStatus, string newStatus)
    {
        if (string.Equals(currentStatus, newStatus, StringComparison.OrdinalIgnoreCase))
            return true;

        return currentStatus switch
        {
            QuoteStatuses.Draft => newStatus is QuoteStatuses.Validated or QuoteStatuses.Rejected,
            QuoteStatuses.Validated => newStatus is QuoteStatuses.Sent or QuoteStatuses.Rejected,
            QuoteStatuses.Sent => newStatus is QuoteStatuses.Accepted or QuoteStatuses.Rejected,
            QuoteStatuses.Accepted => newStatus == QuoteStatuses.ConvertedToOrder,
            QuoteStatuses.Rejected => false,
            QuoteStatuses.ConvertedToOrder => false,
            _ => false
        };
    }

    private static QuoteReadDto MapToReadDto(Quote quote)
    {
        return new QuoteReadDto
        {
            Id = quote.Id,
            QuoteNumber = quote.QuoteNumber,
            CustomerName = quote.CustomerName,
            CustomerEmail = quote.CustomerEmail,
            QuoteDate = quote.QuoteDate,
            ValidUntil = quote.ValidUntil,
            LeadSource = quote.LeadSource,
            OpportunityReference = quote.OpportunityReference,
            Status = quote.Status,
            Notes = quote.Notes,
            TaxRate = quote.TaxRate,
            Subtotal = quote.Subtotal,
            TaxAmount = quote.TaxAmount,
            Total = quote.Total,
            CreatedAt = quote.CreatedAt,
            Details = quote.Details.Select(d => new QuoteDetailReadDto
            {
                Id = d.Id,
                ItemCode = d.ItemCode,
                Description = d.Description,
                Quantity = d.Quantity,
                Unit = d.Unit,
                UnitPrice = d.UnitPrice,
                Total = d.Total
            }).ToList()
        };
    }
}