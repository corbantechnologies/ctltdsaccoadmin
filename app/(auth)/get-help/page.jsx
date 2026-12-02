import GetHelpForm from "@/components/support/GetHelpForm";

export const metadata = { title: "Can't sign in? Get help" };

export default function GetHelpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-8">
      <div className="w-full max-w-lg">
        <GetHelpForm />
      </div>
    </div>
  );
}
