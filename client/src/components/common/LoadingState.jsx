export default function LoadingState({ label = "Loading..." }) {
  return (
    <div className="flex min-h-64 items-center justify-center" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D8C3A5] border-t-[#493326]" />
      <span className="ml-3 text-sm text-[#81796F]">{label}</span>
    </div>
  );
}
