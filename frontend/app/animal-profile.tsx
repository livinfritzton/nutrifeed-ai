import React, {useState} from 'react';
import {View, Text, TouchableOpacity} from 'react-native';
import {router} from 'expo-router';
import {api, Animal} from '../src/api';
import {Page, Card, T, Field, Button, useApp} from '../src/ui';

export default function Profile() {
  const a = useApp();

  const [w,W] = useState(String(a.animal.body_weight_kg));
  const [m,M] = useState(String(a.animal.milk_yield_liters));

  const [stage,S] = useState<Animal['lactation_stage']>(a.animal.lactation_stage);
  const [lact,L] = useState<'first'|'second'|'later'>(a.animal.lactation_number || 'later');
  const [confirmed,C] = useState(false);
  const [req,R] = useState<Record<string,unknown> | null>(null);
  const [busy,B] = useState(false);
  const [err,E] = useState('');

  const valid =
    w.trim() !== '' && m.trim() !== '' &&
    Number.isFinite(+w) && +w >= 250 && +w <= 500 &&
    Number.isFinite(+m) && +m > 0 && +m <= 15 &&
    confirmed;

  const animal: Animal = {
    animal_type:'dairy_cow',
    body_weight_kg:+w,
    milk_yield_liters:+m,
    milk_fat_pct:4,
    lactation_stage:stage,
    lactation_number:lact,
    scope_confirmed:confirmed
  };

  const clear = () => { R(null); E(''); };

  const fmt = (x:unknown) =>
    typeof x === 'number' && Number.isFinite(x)
      ? x.toFixed(2) : 'Unavailable';

  const nutrients = req ? [
    {name:'Dry matter',value:`${fmt(req.dm_min)} - ${fmt(req.dm_max)}`,unit:'kg/day'},
    {name:'Digestible nutrients (TDN)',value:fmt(req.tdn),unit:'kg/day'},
    {name:'Crude protein',value:fmt(req.cp),unit:'kg/day'},
    {name:'Calcium',value:fmt(req.ca_g),unit:'g/day'},
    {name:'Phosphorus',value:fmt(req.p_g),unit:'g/day'}
  ] : [];

  function choice(label:string,active:boolean,action:()=>void) {
    return (
      <TouchableOpacity key={label} disabled={busy}
        onPress={()=>{clear();action()}}
        style={{
          flex:1,padding:12,borderRadius:10,
          backgroundColor:active?'#14532D':'#F1F5F9'
        }}>
        <Text style={{
          textAlign:'center',fontWeight:'700',
          color:active?'white':'#334155'
        }}>{a.t(label)}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <Page title="Animal profile">
      <Card>
        <Text style={{fontSize:22,fontWeight:'800',color:'#14532D'}}>
          {a.t("Dairy cow profile")}
        </Text>
        <T>Adult lactating dairy cow only</T>

        <Field label="Body weight (kg)" value={w}
          onChange={v=>{if(!busy){W(v);clear()}}}/>
        <Field label="Daily milk (litres)" value={m}
          onChange={v=>{if(!busy){M(v);clear()}}}/>
        <T>Reference calculations assume 4% milk fat.</T>

        <T>Lactation number</T>
        <View style={{flexDirection:'row',gap:8}}>
          {(['first','second','later'] as const).map(x=>
            choice(x,lact===x,()=>L(x))
          )}
        </View>

        <T>Lactation stage</T>
        <View style={{flexDirection:'row',gap:8}}>
          {(['early','mid','late'] as const).map(x=>
            choice(x,stage===x,()=>S(x))
          )}
        </View>

        <Button disabled={busy}
          label={(confirmed?'Confirmed: ':'Confirm: ')+'Healthy adult lactating cow, not beyond 7 months pregnant'}
          onPress={()=>{C(!confirmed);clear()}}/>

        <Button label={busy?'Calculating...':'Check requirements'}
          disabled={!valid||busy}
          onPress={async()=>{
            B(true);clear();
            try {R(await api.requirements(animal))}
            catch(e){E(String(e))}
            finally{B(false)}
          }}/>

        {!!err&&<T>{err}</T>}
      </Card>

      {req&&(
        <Card>
          <Text style={{fontSize:22,fontWeight:'800',color:'#14532D'}}>
            {a.t("Daily nutritional requirements")}
          </Text>

          {nutrients.map(n=>(
            <View key={n.name} style={{
              backgroundColor:'#F0FDF4',
              padding:16,borderRadius:14,gap:4
            }}>
              <T>{a.t(n.name)}</T>
              <Text style={{
                fontSize:30,fontWeight:'800',color:'#166534'
              }}>{n.value}</Text>
              <T>{a.t(n.unit)}</T>
            </View>
          ))}

          <T>Reference estimates, not laboratory measurements.</T>

          {(req.source as {refs?:string[]}|undefined)?.refs?.map(
            (x,i)=><T key={i}>{x}</T>
          )}
        </Card>
      )}

      <Button label="Continue to inventory"
        disabled={!valid||busy||!req||typeof req.dm_min!=='number'}
        onPress={()=>{
          a.setAnimal(animal);
          a.setResult(null);
          router.push('/inventory');
        }}/>
    </Page>
  );
}


