export function Section({
  title,
  values,
}: {
  title: string;
  values: Record<string, string | undefined>;
}) {
  const fields = Object.entries(values).filter(([, v]) => v);
  return fields.length ? (
    <section className="sm-box">
      <h2>{title}</h2>
      <dl className="sm-values">
        {fields.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  ) : null;
}
