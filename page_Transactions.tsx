import { useState } from "react";
import type { Card, Transaction, TransactionType, PaymentMethod } from "./domain_types";
import { brl } from "./lib_format";

const categories=["Moradia","Alimentação","Transporte","Saúde","Educação","Lazer","Compras","Assinaturas","Contas","Viagem","Impostos","Doações","Cuidados pessoais","Investimentos"];
const methods:PaymentMethod[]=["Cartão de crédito","Débito","Pix","Boleto","Dinheiro","Transferência"];

export default function Transactions({transactions,cards,onAdd,onDelete}:{transactions:Transaction[];cards:Card[];onAdd:(t:Transaction)=>Promise<void>;onDelete:(id:string)=>Promise<void>}) {
  const [open,setOpen]=useState(false); const [form,setForm]=useState<Partial<Transaction>>({date:new Date().toISOString().slice(0,10),type:"Saída",paymentMethod:"Pix",category:"Alimentação"});
  const set=(k:keyof Transaction,v:any)=>setForm(x=>({...x,[k]:v}));
  async function save(e:React.FormEvent){e.preventDefault();await onAdd({date:form.date!,description:form.description||"lançamento",category:form.category!,subcategory:form.subcategory,amount:Number(form.amount||0),paymentMethod:form.paymentMethod!,cardId:form.cardId,type:form.type as TransactionType,totalInstallments:Number(form.totalInstallments||1),firstInstallmentDate:form.firstInstallmentDate||form.date});setOpen(false);setForm({date:new Date().toISOString().slice(0,10),type:"Saída",paymentMethod:"Pix",category:"Alimentação"});}
  return <div><header className="page-head"><div><h1>lançamentos</h1><p>registre qualquer movimentação em poucos segundos.</p></div><button className="primary" onClick={()=>setOpen(true)}>+ novo lançamento</button></header>
    <section className="panel table-panel"><table><thead><tr><th>data</th><th>descrição</th><th>categoria</th><th>forma</th><th>tipo</th><th>valor</th><th></th></tr></thead><tbody>{transactions.slice().reverse().map(t=><tr key={t.id}><td>{new Date(t.date+"T12:00:00").toLocaleDateString("pt-BR")}</td><td>{t.description}</td><td>{t.category}</td><td>{t.paymentMethod}</td><td>{t.type}</td><td>{brl(t.amount)}</td><td><button className="link danger" onClick={()=>t.id&&onDelete(t.id)}>excluir</button></td></tr>)}</tbody></table>{transactions.length===0&&<div className="empty">nenhum lançamento cadastrado.</div>}</section>
    {open&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><h2>novo lançamento</h2><button onClick={()=>setOpen(false)}>×</button></div><form className="form-grid" onSubmit={save}>
      <label>valor<input type="number" step="0.01" min="0" value={form.amount??""} onChange={e=>set("amount",e.target.value)} required/></label>
      <label>data<input type="date" value={form.date} onChange={e=>set("date",e.target.value)} required/></label>
      <label className="span2">descrição<input value={form.description??""} onChange={e=>set("description",e.target.value)} placeholder="ex.: mercado"/></label>
      <label>categoria<select value={form.category} onChange={e=>set("category",e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>forma de pagamento<select value={form.paymentMethod} onChange={e=>set("paymentMethod",e.target.value)}>{methods.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>tipo<select value={form.type} onChange={e=>set("type",e.target.value)}><option>Saída</option><option>Entrada</option><option>Investimento</option><option>Transferência</option><option>Pagamento de cartão</option></select></label>
      {form.paymentMethod==="Cartão de crédito"&&<label>cartão<select value={form.cardId??""} onChange={e=>set("cardId",e.target.value)}>{cards.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      {form.type==="Saída"&&form.paymentMethod==="Cartão de crédito"&&<><label>nº parcelas<input type="number" min="1" value={form.totalInstallments??1} onChange={e=>set("totalInstallments",e.target.value)}/></label><label>1ª parcela<input type="date" value={form.firstInstallmentDate??form.date} onChange={e=>set("firstInstallmentDate",e.target.value)}/></label></>}
      <div className="modal-actions span2"><button type="button" className="secondary" onClick={()=>setOpen(false)}>cancelar</button><button className="primary">salvar</button></div>
    </form></div></div>}</div>
}