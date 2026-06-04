import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#f59e0b";
const ABI = [
  { name:"report", type:"function", stateMutability:"nonpayable", inputs:[{name:"symbol",type:"string"},{name:"price",type:"uint256"}], outputs:[] },
  { name:"getPrice", type:"function", stateMutability:"view", inputs:[{name:"symbol",type:"string"}], outputs:[{name:"price",type:"uint256"},{name:"updatedAt",type:"uint256"}] },
  { name:"getFeed", type:"function", stateMutability:"view", inputs:[{name:"symbol",type:"string"}], outputs:[{type:"tuple",components:[{name:"symbol",type:"string"},{name:"price",type:"uint256"},{name:"updatedAt",type:"uint256"},{name:"reporter",type:"address"}]}] },
  { name:"totalFeeds", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
  { name:"symbols", type:"function", stateMutability:"view", inputs:[{name:"idx",type:"uint256"}], outputs:[{type:"string"}] },
  { name:"reporters", type:"function", stateMutability:"view", inputs:[{name:"addr",type:"address"}], outputs:[{type:"bool"}] },
] as const;
const COMMON_SYMBOLS=["ETH","BTC","ARC","USDC","BNB","SOL","AVAX","MATIC"];
const s: Record<string,React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14},
};
function FeedRow({symbol}:{symbol:string}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"getFeed",args:[symbol]});
  if(!data)return null;
  const f=data as {symbol:string;price:bigint;updatedAt:bigint;reporter:string};
  if(!f.updatedAt)return null;
  const price=(Number(f.price)/1e8).toFixed(2);
  return(
    <div style={{display:"flex",justifyContent:"space-between",padding:"12px 0",borderBottom:"1px solid #1e2533"}}>
      <span style={{fontWeight:700,color:ACCENT}}>{f.symbol}</span>
      <span style={{fontWeight:700}}>${price}</span>
      <span style={{fontSize:12,color:"#64748b"}}>{new Date(Number(f.updatedAt)*1000).toLocaleTimeString()}</span>
    </div>
  );
}
export default function App(){
  const {isConnected,address}=useAccount();
  const [tab,setTab]=useState<"prices"|"report">("prices");
  const [form,setForm]=useState({symbol:"ETH",price:"300000000000"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading:confirming}=useWaitForTransactionReceipt({hash});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalFeeds"});
  const {data:isReporter}=useReadContract({address:ADDR,abi:ABI,functionName:"reporters",args:[address!],query:{enabled:!!address}});
  return(
    <div style={s.page}>
      <div style={s.header}><div><div style={s.title}>🔮 YottaOracle</div><div style={{fontSize:13,color:"#64748b"}}>On-chain price oracle • {total?.toString()??0} feeds</div></div><ConnectButton/></div>
      {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to view oracle data</div>:(
        <><div style={s.tabs}><button style={s.tab(tab==="prices")} onClick={()=>setTab("prices")}>Live Prices</button><button style={s.tab(tab==="report")} onClick={()=>setTab("report")}>Report Price</button></div>
        {tab==="prices"&&<div style={s.card}><div style={{fontWeight:700,marginBottom:16}}>Price Feeds</div>{COMMON_SYMBOLS.map(sym=><FeedRow key={sym} symbol={sym}/>)}</div>}
        {tab==="report"&&<div style={s.card}>
          <div style={{fontWeight:700,marginBottom:8}}>Submit Price {isReporter?<span style={{fontSize:12,color:"#4ade80",marginLeft:8}}>✓ Reporter</span>:<span style={{fontSize:12,color:"#ef4444",marginLeft:8}}>✗ Not reporter</span>}</div>
          <label style={s.label}>Symbol</label><input style={s.input} value={form.symbol} onChange={e=>setForm({...form,symbol:e.target.value})} placeholder="ETH, BTC..."/>
          <label style={s.label}>Price (8 decimals, e.g. 300000000000 = $3000.00)</label><input type="number" style={s.input} value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/>
          <button style={{...s.btn,opacity:(isPending||confirming)?0.6:1}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"report",args:[form.symbol,BigInt(form.price)]})} disabled={isPending||confirming}>{isPending||confirming?"Reporting...":"Submit Price 🔮"}</button>
        </div>}</>
      )}
    </div>
  );
}