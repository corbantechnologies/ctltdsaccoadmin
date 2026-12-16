import PageSkeleton from "./PageSkeleton";

// Kept under its old name so every page that used the spinner now shows
// a page-shaped skeleton instead.
function LoadingSpinner() {
  return <PageSkeleton />;
}

export default LoadingSpinner;
