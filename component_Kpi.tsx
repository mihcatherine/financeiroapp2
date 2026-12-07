import { ReactNode } from "react";
export default function Kpi({label,value,icon}: {label:string; value:string; icon?:ReactNode}) {
  return <div className="kpi"><div className="kpi-top"><span>{label}</span>{icon}</div><strong>{value}</strong></div>
}