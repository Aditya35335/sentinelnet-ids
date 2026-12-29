export default function AlertsTable({alerts}){

return(

<table style={{width:"100%",color:"#c8daf0"}}>

<thead>
<tr>
<th>Time</th>
<th>Type</th>
<th>Source</th>
<th>Destination</th>
<th>Severity</th>
</tr>
</thead>

<tbody>

{alerts.map((a,i)=>(
<tr key={i}>
<td>{a.time}</td>
<td>{a.type}</td>
<td>{a.src}</td>
<td>{a.dst}</td>
<td>{a.severity}</td>
</tr>
))}

</tbody>

</table>

)

}