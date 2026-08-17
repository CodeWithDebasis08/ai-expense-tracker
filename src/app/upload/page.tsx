import { AppShell } from "@/components/layout/app-shell";
import { CsvUploader } from "./csv-uploader";

export default function UploadPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold text-text-primary">
            Upload
          </h2>
          <p className="text-sm text-text-secondary mt-1">
            Import bank statements and receipts as CSV files
          </p>
        </div>

        <CsvUploader />
      </div>
    </AppShell>
  );
}
