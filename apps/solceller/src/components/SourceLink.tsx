export function SourceLink({ source }: { source: { label: string; href: string } }) {
  return (
    <a href={source.href} className="underline underline-offset-2">
      {source.label}
    </a>
  );
}
