import Globe from "react-globe.gl"
import { useEffect, useState } from "react"

export default function WorldMap() {

const [arcs,setArcs] = useState([])

useEffect(()=>{

const interval = setInterval(()=>{

const newArc = {
startLat: Math.random()*180 - 90,
startLng: Math.random()*360 - 180,
endLat: Math.random()*180 - 90,
endLng: Math.random()*360 - 180,
color: ["#ff3366","#ff8c00","#ffd700"]
}

setArcs(prev => [...prev.slice(-20), newArc])

},2000)

return ()=>clearInterval(interval)

},[])

return(

<div style={{height:"400px"}}>

<Globe
backgroundColor="#050b14"
arcsData={arcs}
arcColor={"color"}
arcDashLength={0.4}
arcDashGap={2}
arcDashAnimateTime={2000}
/>

</div>

)

}