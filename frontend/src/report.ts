import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {Platform} from 'react-native';
import {Animal,Result} from './api';

const esc=(value:unknown)=>String(value??'Unavailable')
  .replace(/&/g,'&amp;')
  .replace(/</g,'&lt;')
  .replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;')
  .replace(/'/g,'&#39;');

const num=(value:number|null|undefined)=>
  value==null||!Number.isFinite(value)
    ?'Not specified':value.toFixed(2);

export async function exportFeedReport(
  animal:Animal,
  result:Result,
  baseline?:number
){
  if(result.status!=='feasible'){
    throw new Error('A feasible formulation is required.');
  }

  const cost=result.daily_cost_inr;
  const total=result.items.reduce((s,x)=>s+x.kg_as_fed,0);

  const savings=baseline!=null&&Number.isFinite(baseline)&&
    baseline>0&&cost!=null?baseline-cost:null;

  const html=`
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <title>NutriFeed AI - Feed Report</title>
    <style>
      @page {size:A4;margin:15mm;}
      * {box-sizing:border-box;}
      body {
        font-family:Arial,sans-serif;
        color:#1e293b;
        font-size:12px;
        line-height:1.6;
        margin:0;
      }
      .header {
        background:#14532D;
        color:white;
        padding:25px;
        border-radius:12px;
      }
      h1 {font-size:30px;margin:0;}
      h2 {
        color:#14532D;
        font-size:19px;
        border-bottom:2px solid #BBF7D0;
        padding-bottom:6px;
        margin-top:25px;
      }
      .summary {
        background:#F0FDF4;
        border:1px solid #BBF7D0;
        padding:18px;
        border-radius:10px;
        margin-top:18px;
      }
      .amount {
        font-size:30px;
        font-weight:bold;
        color:#166534;
      }
      table {
        width:100%;
        border-collapse:collapse;
        margin:12px 0;
      }
      th {
        background:#14532D;
        color:white;
        text-align:left;
        padding:10px;
      }
      td {
        padding:9px;
        border-bottom:1px solid #E2E8F0;
      }
      tr:nth-child(even) td {background:#F8FAFC;}
      tr {break-inside:avoid;}
      thead {display:table-header-group;}
      .warning {
        background:#FFFBEB;
        border:1px solid #FCD34D;
        padding:14px;
        border-radius:8px;
        margin:18px 0;
      }
      .footer {
        margin-top:25px;
        border-top:1px solid #CBD5E1;
        padding-top:12px;
        color:#64748B;
        font-size:10px;
      }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>NutriFeed AI</h1>
      <div>Scan. Analyze. Optimize. Save.</div>
      <div>Livestock Feed Formulation Report</div>
      <div>Team MindBot</div>
    </div>

    <p>
      Generated: ${esc(new Date().toLocaleString('en-IN'))}
    </p>

    <div class="warning">
      <strong>PRELIMINARY CANDIDATE - NOT CERTIFIED</strong><br/>
      Expert validation is required before actual feeding.
      Reference nutrient estimates are not laboratory measurements.
    </div>

    <div class="summary">
      Estimated daily feed cost
      <div class="amount">INR ${num(cost)}</div>
      Total ration: ${num(total)} kg/day as fed<br/>
      Optimization mode: ${esc(result.mode)}
    </div>

    <h2>1. Animal Profile</h2>

    <table>
      <tbody>
        <tr><td>Animal</td><td>Adult lactating dairy cow</td></tr>
        <tr><td>Body weight</td><td>${num(animal.body_weight_kg)} kg</td></tr>
        <tr><td>Milk production</td><td>${num(animal.milk_yield_liters)} L/day</td></tr>
        <tr><td>Milk fat</td><td>${num(animal.milk_fat_pct)} %</td></tr>
        <tr><td>Lactation stage</td><td>${esc(animal.lactation_stage)}</td></tr>
        <tr><td>Lactation number</td><td>${esc(animal.lactation_number)}</td></tr>
      </tbody>
    </table>

    <h2>2. Candidate Ingredient Composition</h2>

    <table>
      <thead>
        <tr>
          <th>Ingredient</th>
          <th>kg/day as fed</th>
          <th>Cost INR/day</th>
        </tr>
      </thead>
      <tbody>
        ${result.items.map(x=>`
          <tr>
            <td>${esc(x.name)}</td>
            <td>${num(x.kg_as_fed)}</td>
            <td>${num(x.cost_inr)}</td>
          </tr>
        `).join('')}
        <tr>
          <td><strong>Total</strong></td>
          <td><strong>${num(total)}</strong></td>
          <td><strong>${num(cost)}</strong></td>
        </tr>
      </tbody>
    </table>

    <h2>3. Nutritional Assessment</h2>

    <table>
      <thead>
        <tr>
          <th>Nutrient</th>
          <th>Modeled value</th>
          <th>Minimum</th>
          <th>Maximum</th>
        </tr>
      </thead>
      <tbody>
        ${result.nutrients.map(n=>`
          <tr>
            <td>${esc(n.name)} (${esc(n.unit)})</td>
            <td>${num(n.modeled_value)}</td>
            <td>${num(n.target_min)}</td>
            <td>${num(n.target_max)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <h2>4. Financial Comparison</h2>

    <table>
      <tbody>
        <tr>
          <td>Estimated daily feed cost</td>
          <td>INR ${num(cost)}</td>
        </tr>
        <tr>
          <td>Projected 30-day feed cost</td>
          <td>INR ${num(cost==null?null:cost*30)}</td>
        </tr>

        ${savings!=null?`
          <tr>
            <td>Current daily expenditure</td>
            <td>INR ${num(baseline)}</td>
          </tr>
          <tr>
            <td>Daily projected savings</td>
            <td>INR ${num(savings)}</td>
          </tr>
          <tr>
            <td>30-day projected savings</td>
            <td>INR ${num(savings*30)}</td>
          </tr>
          <tr>
            <td>Annual projected savings</td>
            <td>INR ${num(savings*365)}</td>
          </tr>
        `:''}
      </tbody>
    </table>

    <p>
      Projections assume unchanged prices and daily feeding.
      Nutritional equivalence of the existing ration has not been established.
    </p>

    <h2>5. Scientific Warnings</h2>

    <div class="warning">
      <ul>
        ${result.warnings.map(x=>`<li>${esc(x)}</li>`).join('')}
        <li>Preliminary quality screening cannot certify feed safety.</li>
        <li>Actual nutrient concentrations may differ from reference values.</li>
        <li>Consult an animal nutrition expert before feeding.</li>
      </ul>
    </div>

    <h2>6. Scientific References</h2>

    <ul>
      ${result.sources.map(x=>`<li>${esc(x)}</li>`).join('')}
    </ul>

    <div class="footer">
      NutriFeed AI | Team MindBot<br/>
      Reference-based livestock feed decision support.<br/>
      This report is not a laboratory certificate or veterinary prescription.
    </div>
  </body>
  </html>`;

  if(Platform.OS==='web'){
    await Print.printAsync({html});
    return;
  }

  const file=await Print.printToFileAsync({html});

  if(await Sharing.isAvailableAsync()){
    await Sharing.shareAsync(file.uri,{
      mimeType:'application/pdf',
      dialogTitle:'NutriFeed AI - Feed Report',
      UTI:'com.adobe.pdf'
    });
  }else{
    throw new Error('PDF generated, but sharing is unavailable.');
  }
}
