import PageSkeleton from "./PageSkeleton";

// Kept under its old name so every page that used the spinner now shows
// a page-shaped skeleton instead.
function MemberLoadingSpinner() {
  return <PageSkeleton />;
}

export default MemberLoadingSpinner;
