import { prisma } from "@/lib/db";
import { isAdminSecretValid } from "@/lib/admin";
import { AdminReportActions } from "@/components/AdminReportActions";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ secret?: string }>;
}) {
  const { secret = "" } = await searchParams;

  if (!isAdminSecretValid(secret)) {
    return (
      <div className="page">
        <h1>Admin access required</h1>
        <p>Provide a valid secret to view reports.</p>
      </div>
    );
  }

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      explanation: true,
    },
  });

  const isDev = process.env.NODE_ENV !== "production";

  return (
    <div className="page">
      <header className="hero">
        <div>
          <h1>Safety Reports</h1>
          <p>Review and resolve flagged answers.</p>
        </div>
      </header>

      <div className="stack">
        {isDev ? (
          <section className="card">
            <h3>Dev Tools</h3>
            <p className="muted">
              Create a test report for quick admin QA.
            </p>
            <form
              method="POST"
              action={`/api/admin/reports/test?secret=${encodeURIComponent(
                secret,
              )}`}
            >
              <button className="btn" type="submit">
                Create test report
              </button>
            </form>
          </section>
        ) : null}
        {reports.length === 0 ? (
          <section className="card">
            <h3>No reports yet</h3>
            <p className="muted">
              When users flag an answer, it will appear here for review.
            </p>
          </section>
        ) : null}
        {reports.map((report) => (
          <section key={report.id} className="card">
            <h3>Report</h3>
            <p className="muted">Created {report.createdAt.toLocaleString()}</p>
            <p>
              <strong>Status:</strong> {report.status}
            </p>
            <p>
              <strong>Category:</strong> {report.category}
            </p>
            <p>
              <strong>Explanation:</strong> {report.explanationId}
            </p>
            {report.reason ? (
              <p>
                <strong>Reason:</strong> {report.reason}
              </p>
            ) : null}
            <AdminReportActions reportId={report.id} secret={secret} />
          </section>
        ))}
      </div>
    </div>
  );
}
