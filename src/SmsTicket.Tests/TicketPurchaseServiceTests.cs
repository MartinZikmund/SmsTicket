using SmsTicket.Data;
using SmsTicket.Data.Models;
using SmsTicket.Services;
using SmsTicket.Services.Confirmation;
using SmsTicket.Services.PurchaseHistory;
using SmsTicket.Services.Sms;

namespace SmsTicket.Tests;

[TestClass]
public class TicketPurchaseServiceTests
{
    private string _directory = null!;
    private PurchaseHistoryService _history = null!;

    [TestInitialize]
    public void Setup()
    {
        _directory = Path.Combine(Path.GetTempPath(), "SmsTicketTests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(_directory);
        _history = new(Path.Combine(_directory, "history.json"));
    }

    [TestCleanup]
    public void Cleanup() => Directory.Delete(_directory, recursive: true);

    [TestMethod]
    public async Task Prepare_WhenSmsPrepared_RecordsThePurchase()
    {
        FakeListener listener = new();

        var result = await PrepareAsync(SmsPrepareResult.Prepared, listener);

        Assert.AreEqual(SmsPrepareResult.Prepared, result);
        var record = (await _history.GetAllAsync()).Single();
        Assert.AreEqual(Ticket.Id, record.TicketId);
        Assert.AreEqual(listener.TicketId, record.Id);
    }

    [TestMethod]
    [DataRow(SmsPrepareResult.NotSupported)]
    [DataRow(SmsPrepareResult.Cancelled)]
    public async Task Prepare_WhenSmsNotPrepared_RecordsNothing(SmsPrepareResult outcome)
    {
        var result = await PrepareAsync(outcome, new FakeListener());

        Assert.AreEqual(outcome, result);
        Assert.AreEqual(0, (await _history.GetAllAsync()).Count);
    }

    private static City City => DataSource.Cities.First(c => c.Id == "PHA");

    private static TicketType Ticket => City.TicketTypes[0];

    private Task<SmsPrepareResult> PrepareAsync(SmsPrepareResult outcome, FakeListener listener)
    {
        TicketPurchaseService service = new(
            new FakeSmsService(outcome),
            _history,
            listener,
            new FakeTimeProvider(new DateTimeOffset(2027, 1, 1, 12, 0, 0, TimeSpan.Zero)));

        return service.PrepareAsync(City, Ticket);
    }

    private sealed class FakeSmsService(SmsPrepareResult outcome) : ISmsService
    {
        public Task<SmsPrepareResult> PrepareSmsAsync(string recipientNumber, string text) => Task.FromResult(outcome);
    }

    private sealed class FakeListener : IConfirmationSmsListener
    {
        public Guid? TicketId { get; private set; }

        public void Start(Guid ticketId) => TicketId = ticketId;
    }
}
