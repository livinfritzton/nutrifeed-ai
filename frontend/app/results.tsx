import {exportFeedReport} from '../src/report';
import React,{useState} from 'react';
import {router} from 'expo-router';
import {View,Text} from 'react-native';
import {Page,Card,T,Field,Button,useApp} from '../src/ui';
import {Result} from '../src/api';

const money=(n:number)=>'INR '+n.toLocaleString('en-IN',{
  minimumFractionDigits:2,maximumFractionDigits:2
});

export default function Results(){
  const a=useApp();
  const r:Result|null=a.result;
  const [baseline,B]=useState(''); const [exporting,EX]=useState(false); const [reportError,RE]=useState('');

  const cost=r?.status==='feasible'?r.daily_cost_inr:null;
  const valid=baseline.trim()!==''&&
    Number.isFinite(+baseline)&&+baseline>0&&cost!=null;

  const savings=valid?+baseline-cost!:0;
  const total=r?.items.reduce((sum,x)=>sum+x.kg_as_fed,0)||0;

  return (
    <Page title="Formulation results">
      {!r?<T>No result yet.</T>:(
        <>
          <Card>
            <Text style={{
              fontSize:22,fontWeight:'800',
              color:r.status==='feasible'?'#166534':'#B91C1C'
            }}>
              {r.status==='feasible'?'Candidate formulation ready':'No feasible candidate'}
            </Text>

            <T>Mode: {r.mode}</T>

            {r.status==='feasible'&&(
              <>
                <T>Daily feed cost</T>
                <Text style={{fontSize:36,fontWeight:'800',color:'#14532D'}}>
                  {cost==null?'Unavailable':money(cost)}
                </Text>
                <T>Total ration: {total.toFixed(2)} kg/day as fed</T>
              </>
            )}
          </Card>

          {r.status==='feasible'&&(
            <>
              <Card>
                <Text style={{fontSize:22,fontWeight:'800'}}>
                  Ration composition
                </Text>

                {r.items.map((x,i)=>(
                  <View key={i} style={{gap:6,marginBottom:12}}>
                    <Text style={{fontWeight:'700',fontSize:17}}>
                      {x.name}
                    </Text>

                    <T>{x.kg_as_fed.toFixed(2)} kg/day</T>

                    <View style={{
                      height:12,backgroundColor:'#E2E8F0',
                      borderRadius:8,overflow:'hidden'
                    }}>
                      <View style={{
                        height:12,backgroundColor:'#16A34A',
                        width:`${total>0?Math.min(100,x.kg_as_fed/total*100):0}%`
                      }}/>
                    </View>

                    <T>{money(x.cost_inr)}/day</T>
                  </View>
                ))}
              </Card>

              <Card>
                <Text style={{fontSize:22,fontWeight:'800'}}>
                  Nutritional balance
                </Text>

                {r.nutrients.map((n,i)=>{
                  const eps=1e-6*Math.max(1,Math.abs(n.modeled_value),
                    Math.abs(n.target_min??0),Math.abs(n.target_max??0));

                  const hasTarget=n.target_min!=null||n.target_max!=null;
                  const met=hasTarget&&
                    (n.target_min==null||n.modeled_value>=n.target_min-eps)&&
                    (n.target_max==null||n.modeled_value<=n.target_max+eps);

                  const ref=n.target_max??n.target_min;
                  const pct=ref!=null&&ref>0
                    ?Math.max(0,Math.min(100,n.modeled_value/ref*100)):0;

                  return (
                    <View key={i} style={{
                      backgroundColor:'#F8FAFC',
                      padding:16,borderRadius:14,gap:8
                    }}>
                      <Text style={{fontWeight:'700',fontSize:17}}>
                        {n.name}
                      </Text>
                      <Text style={{
                        fontSize:27,fontWeight:'800',
                        color:met?'#166534':'#334155'
                      }}>
                        {n.modeled_value.toFixed(2)} {n.unit}
                      </Text>

                      <T>Minimum: {n.target_min?.toFixed(2)??'Not specified'}</T>
                      <T>Maximum: {n.target_max?.toFixed(2)??'Not specified'}</T>

                      {ref!=null&&ref>0&&(
                        <View style={{
                          height:10,backgroundColor:'#E2E8F0',
                          borderRadius:8,overflow:'hidden'
                        }}>
                          <View style={{
                            height:10,
                            backgroundColor:met?'#16A34A':'#DC2626',
                            width:`${pct}%`
                          }}/>
                        </View>
                      )}

                      <Text style={{
                        color:!hasTarget?'#64748B':met?'#166534':'#B91C1C',
                        fontWeight:'700'
                      }}>
                        {!hasTarget?'No modeled target':met?'Modeled target met':'Outside modeled target'}
                      </Text>
                    </View>
                  );
                })}
              </Card>

              <Card>
                <Text style={{fontSize:22,fontWeight:'800'}}>
                  Feed cost comparison
                </Text>

                <Field label="Current daily feed expenditure (INR)"
                  value={baseline} onChange={B}/>

                <T>Optimized daily cost: {cost==null?'Unavailable':money(cost)}</T>

                {valid&&(
                  <>
                    <T>Current daily cost: {money(+baseline)}</T>

                    {[
                      {name:'Current expenditure',value:+baseline,color:'#94A3B8'},
                      {name:'Optimized expenditure',value:cost!,color:'#16A34A'}
                    ].map(x=>(
                      <View key={x.name} style={{gap:6}}>
                        <T>{x.name}</T>
                        <View style={{
                          height:16,backgroundColor:'#E2E8F0',
                          borderRadius:8,overflow:'hidden'
                        }}>
                          <View style={{
                            height:16,backgroundColor:x.color,
                            width:`${x.value/Math.max(+baseline,cost!)*100}%`
                          }}/>
                        </View>
                      </View>
                    ))}

                    {[
                      {name:'Daily savings',value:money(savings)},
                      {name:'30-day projected savings',value:money(savings*30)},
                      {name:'Annual projected savings',value:money(savings*365)},
                      {name:'Cost reduction',value:(savings/+baseline*100).toFixed(1)+'%'}
                    ].map(x=>(
                      <View key={x.name} style={{
                        padding:16,borderRadius:12,
                        backgroundColor:savings>=0?'#F0FDF4':'#FEF2F2'
                      }}>
                        <T>{x.name}</T>
                        <Text style={{
                          fontSize:27,fontWeight:'800',
                          color:savings>=0?'#166534':'#B91C1C'
                        }}>{x.value}</Text>
                      </View>
                    ))}
                  </>
                )}

                <T>Projections assume unchanged prices and daily feeding. Nutritional equivalence of the existing ration is not established.</T>
              </Card>
            </>
          )}

          <Card>
            <Text style={{fontSize:20,fontWeight:'800'}}>
              Scientific notes
            </Text>
            {r.warnings.map((x,i)=><T key={'w'+i}>{x}</T>)}
            {r.sources.map((x,i)=><T key={'s'+i}>{x}</T>)}
            <T>Candidate formulations require expert validation before actual feeding.</T>
          </Card>
        </>
      )}

      {r?.status==='feasible'&&(
        <Card>
          <Text style={{fontSize:22,fontWeight:'800',color:'#14532D'}}>
            Feed formulation report
          </Text>

          <T>Export the animal profile, candidate ration, nutritional assessment, costs and scientific references.</T>

          <Button
            label={exporting?'Generating report...':'Download / Share PDF'}
            disabled={exporting}
            onPress={async()=>{
              EX(true);
              RE('');
              try{
                await exportFeedReport(
                  a.animal,
                  r,
                  baseline.trim()&&Number.isFinite(+baseline)&&+baseline>0
                    ?+baseline:undefined
                );
              }catch(e){
                RE(String(e));
              }finally{
                EX(false);
              }
            }}
          />

          {!!reportError&&<T>{reportError}</T>}
        </Card>
      )}
      <Button label="Modify inventory" onPress={()=>router.push('/inventory')}/>
      <Button label="Cost simulator" onPress={()=>router.push('/simulator')}/>
      <Button label="Advisory" onPress={()=>router.push('/advisory')}/>
    </Page>
  );
}

