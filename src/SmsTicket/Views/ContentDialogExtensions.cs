namespace SmsTicket.Views;

public static class ContentDialogExtensions
{
    /// <summary>Shows the dialog in the app's own theme; on its own it only follows the system one.</summary>
    public static async Task<ContentDialogResult> ShowThemedAsync(this ContentDialog dialog)
    {
        if (dialog.XamlRoot?.Content is FrameworkElement root)
        {
            dialog.RequestedTheme = root.ActualTheme;
        }

        return await dialog.ShowAsync();
    }
}
