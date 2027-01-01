namespace SmsTicket.Services.Sms;

public class SmsService : ISmsService
{
    public async Task<SmsPrepareResult> PrepareSmsAsync(string recipientNumber, string text)
    {
#if __IOS__
        if (!SmsComposer.CanSendText)
        {
            return SmsPrepareResult.NotSupported;
        }

        return await SmsComposer.ComposeAsync(recipientNumber, text) == MessageUI.MessageComposeResult.Sent
            ? SmsPrepareResult.Prepared
            : SmsPrepareResult.Cancelled;
#else
        var chatMessage = new Windows.ApplicationModel.Chat.ChatMessage();
        chatMessage.Body = text;
        chatMessage.Recipients.Add(recipientNumber);
        try
        {
            await Windows.ApplicationModel.Chat.ChatMessageManager.ShowComposeSmsMessageAsync(chatMessage);
            return SmsPrepareResult.Prepared;
        }
#if __ANDROID__
        // Tablets and other devices without a messaging app
        catch (Android.Content.ActivityNotFoundException)
#else
        catch (Exception ex) when (ex is NotSupportedException or NotImplementedException)
#endif
        {
            return SmsPrepareResult.NotSupported;
        }
#endif
    }
}
