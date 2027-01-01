namespace SmsTicket.Services.Sms;

public interface ISmsService
{
    Task<SmsPrepareResult> PrepareSmsAsync(string recipientNumber, string text);
}

public enum SmsPrepareResult
{
    /// <summary>The messaging app or composer took over. Whether the SMS was sent is usually unknown.</summary>
    Prepared,

    /// <summary>The user closed the composer without sending.</summary>
    Cancelled,

    /// <summary>The device has nothing that can send an SMS.</summary>
    NotSupported,
}
