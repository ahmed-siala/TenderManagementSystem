using IntegratedProjectTenderPlatform.Api.Data;
using IntegratedProjectTenderPlatform.Api.Interfaces;
using IntegratedProjectTenderPlatform.Api.Models;
using IntegratedProjectTenderPlatform.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace IntegratedProjectTenderPlatform.Api.Services;

public class PurchaseOrderService : IPurchaseOrderService
{
    private readonly AppDbContext _context;

    public PurchaseOrderService(AppDbContext context)
    {
        _context = context;
    }

    public async Task SubmitAsync(int id)
    {
        var purchaseOrder = await _context.PurchaseOrders
            .FirstOrDefaultAsync(x => x.Id == id);

        if (purchaseOrder == null)
            throw new Exception("Purchase Order not found");

        purchaseOrder.IsSubmitted = true;

        var stockEntry = new StockEntry
        {
            EntryNumber = $"SE-{DateTime.UtcNow:yyyyMMdd}-{purchaseOrder.Id}",
            PurchaseOrderId = purchaseOrder.Id,
            Warehouse = "Main Warehouse",
            ReceivedDate = DateTime.UtcNow,
            IsReceived = false
        };

        _context.StockEntries.Add(stockEntry);
        var validation = new ProcurementValidation
        {
            ValidationNumber = $"PV-{DateTime.UtcNow:yyyyMMddHHmmss}",
            PurchaseOrderId = purchaseOrder.Id,
            StockEntryId = stockEntry.Id,
            ProjectReference = purchaseOrder.ProjectReference,
            Status = ValidationStatus.Draft
        };

        _context.ProcurementValidations.Add(validation);

        await _context.SaveChangesAsync();
    }
}