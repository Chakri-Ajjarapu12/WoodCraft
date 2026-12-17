export default function Toast({ message, visible }) {
  if (!visible) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#493326] px-5 py-3 text-sm font-semibold text-white shadow-xl">
      {message}
    </div>
  );
}
