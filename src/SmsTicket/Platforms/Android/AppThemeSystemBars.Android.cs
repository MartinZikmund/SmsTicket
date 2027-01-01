using Android.Content.Res;
using AndroidX.Activity;
using Kotlin.Jvm.Functions;
using Color = Android.Graphics.Color;

namespace SmsTicket.Droid;

/// <summary>
/// Picks the system bar icons by the app's theme. By default they follow the system theme again after every
/// rotation and relaunch, see https://github.com/unoplatform/uno/issues/28096.
/// </summary>
internal sealed class AppThemeSystemBars : Java.Lang.Object, IFunction1
{
    public static void Apply(ComponentActivity activity)
    {
        var style = SystemBarStyle.Auto(Color.Transparent, Color.Transparent, new AppThemeSystemBars());
        EdgeToEdge.Enable(activity, style, style);
    }

    public Java.Lang.Object Invoke(Java.Lang.Object? p0) =>
        Java.Lang.Boolean.ValueOf(App.IsDarkTheme ?? IsSystemDark(p0 as Resources));

    private static bool IsSystemDark(Resources? resources) =>
        resources?.Configuration is { } configuration &&
        (configuration.UiMode & UiMode.NightMask) == UiMode.NightYes;
}
