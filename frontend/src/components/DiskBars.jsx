import MeterBar from "./MeterBar";

export default function DiskBars({ disks }) {
  if (!disks?.length) return <div className="loading">No disk data.</div>;
  return (
    <div>
      {disks.map((d) => (
        <MeterBar
          key={d.mountpoint}
          name={d.mountpoint}
          percent={d.percent}
          valueLabel={`${d.used_gb}/${d.total_gb} GB`}
        />
      ))}
    </div>
  );
}
