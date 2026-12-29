import {useState,useEffect} from "react"
import axios from "axios"
import WorldMap from "./components/WorldMap"
import AlertsTable from "./components/AlertsTable"

export default function CloudIDS(){

const [alerts,setAlerts] = useState([])

useEffect(()=>{

axios.get("http://localhost:5000/alerts")
.then(res=>setAlerts(res.data))

const ws = new WebSocket("ws://localhost:5000")

ws.onmessage = (event)=>{

const alert = JSON.parse(event.data)

setAlerts(prev => [alert,...prev.slice(0,50)])

}

},[])

return(

<div style={{
background:"#050b14",
minHeight:"100vh",
color:"#c8daf0",
padding:"20px"
}}>

<h1 style={{color:"#00d4ff"}}>SentinelNet IDS — 3D Threat Globe</h1>

<WorldMap/>

<h2>Live Alerts</h2>

<AlertsTable alerts={alerts}/>

</div>

)

}