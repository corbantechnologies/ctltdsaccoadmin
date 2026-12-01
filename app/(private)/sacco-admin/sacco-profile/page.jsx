import SaccoSettingsManager from "@/components/settings/SaccoSettingsManager";

export const metadata = { title: "SACCO profile" };

export default function SaccoProfilePage() {
  return (
    <div className="w-full">
      <SaccoSettingsManager mode="admin" />
    </div>
  );
}
