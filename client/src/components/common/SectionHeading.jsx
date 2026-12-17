export default function SectionHeading({ eyebrow, title, description, align = "left" }) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B58A50]">{eyebrow}</p>
      )}
      <h2 className="mt-3 text-3xl font-semibold leading-tight text-[#493326] md:text-4xl">{title}</h2>
      {description && <p className="mt-4 leading-7 text-[#81796F]">{description}</p>}
    </div>
  );
}
