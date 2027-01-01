using SmsTicket.Data.Models;
using SmsTicket.Services.Confirmation;
using SmsTicket.Services.PurchaseHistory;
using SmsTicket.Services.Sms;

namespace SmsTicket.Services;

/// <summary>Prepares the ticket SMS and records the purchase.</summary>
public sealed class TicketPurchaseService
{
    private readonly ISmsService _smsService;
    private readonly IPurchaseHistoryService _purchaseHistory;
    private readonly IConfirmationSmsListener _confirmationListener;
    private readonly TimeProvider _timeProvider;

    public TicketPurchaseService(
        ISmsService smsService,
        IPurchaseHistoryService purchaseHistory,
        IConfirmationSmsListener confirmationListener,
        TimeProvider timeProvider)
    {
        _smsService = smsService;
        _purchaseHistory = purchaseHistory;
        _confirmationListener = confirmationListener;
        _timeProvider = timeProvider;
    }

    public async Task<SmsPrepareResult> PrepareAsync(City city, TicketType ticket)
    {
        var record = PurchaseRecord.FromTicket(city, ticket, _timeProvider.GetLocalNow());

        // Listen before the SMS goes out: only messages arriving later are offered
        _confirmationListener.Start(record.Id);
        var result = await _smsService.PrepareSmsAsync(ticket.PhoneNumber, ticket.SmsText);
        if (result == SmsPrepareResult.Prepared)
        {
            await _purchaseHistory.AddAsync(record);
        }

        return result;
    }
}
