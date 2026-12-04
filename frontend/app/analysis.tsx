import FeedVisualGuide from '../src/FeedVisualGuide';
import React from 'react';
import {router} from 'expo-router';
import {Image,Text,View} from 'react-native';
import {Ingredient} from '../src/api';
import {Page,Card,T,Button,useApp} from '../src/ui';

export default function Analysis(){
  const a=useApp();

  const i:Ingredient|undefined=a.ingredients.find(
    (x:Ingredient)=>x.ingredient_id===a.selected
  );

  const nutrient=(key:string)=>{
    const v=i?.nutrients_dm_basis?.[key];
    if(typeof v==='number')return String(v);
    if(v&&typeof v==='object')return String(v.typ);
    return 'Unavailable';
  };

  return (
    <Page title="Feed analysis">

      {!!a.uri&&(
        <Image source={{uri:a.uri}} style={{
          height:220,width:'100%',borderRadius:16
        }}/>
      )}

      {!i?(
        <Card>
          <T>No ingredient selected.</T>
          <Button label="Select ingredient"
            onPress={()=>router.push('/scan')}/>
        </Card>
      ):(
        <>
          <Card>
            <Text style={{
              fontSize:26,fontWeight:'800',color:'#14532D'
            }}>{i.name}</Text>

            <T>{i.form}</T>

            <View style={{
              backgroundColor:'#F0FDF4',
              padding:14,borderRadius:12
            }}>
              <T>Manually identified ingredient</T>
              <T>Quality assessment pending</T>
            </View>
          </Card>

          <Card>
            <Text style={{fontSize:21,fontWeight:'800'}}>
              {a.t("Nutritional reference profile")}
            </Text>

            {[
              ['Dry matter',i.dm_fraction==null
                ?'Unavailable':(i.dm_fraction*100).toFixed(1)+'%'],
              ['Crude protein',i.cp_fraction_dm==null
                ?'Unavailable':(i.cp_fraction_dm*100).toFixed(1)+'% DM'],
              ['Energy (TDN)',nutrient('tdn_pct')==='Unavailable'
                ?'Unavailable':nutrient('tdn_pct')+'% DM'],
              ['Fibre (NDF)',i.ndf_fraction_dm==null
                ?'Unavailable':(i.ndf_fraction_dm*100).toFixed(1)+'% DM'],
              ['Reference price',i.price
                ?'INR '+i.price.typ+'/kg':'Unavailable']
            ].map(([label,value])=>(
              <View key={label} style={{
                backgroundColor:'#F0FDF4',
                padding:15,borderRadius:12,gap:5
              }}>
                <T>{label}</T>
                <Text style={{
                  fontSize:24,fontWeight:'800',color:'#166534'
                }}>{value}</Text>
              </View>
            ))}
          </Card>

          <Card>
            <Text style={{fontSize:20,fontWeight:'800'}}>
              {a.t("Scientific references")}
            </Text>

            {i.source?.refs?.map((x,j)=>(
              <T key={j}>{x}</T>
            ))}

            <T>These values come from reference data, not measurements of the photographed sample.</T>
          </Card>

          <FeedVisualGuide id={i.ingredient_id}/>
<Card>
            <Text style={{
              fontSize:20,fontWeight:'800',color:'#14532D'
            }}>{a.t("Next step: Quality assessment")}</Text>

            <T>Inspect the ingredient for visible concerns, then enter its local price and available quantity.</T>

            {i.optimise===false&&(
              <T>This ingredient is not supported by the current formulation engine.</T>
            )}

            <Button
              label="Continue to quality assessment"
              disabled={i.optimise===false}
              onPress={()=>router.push('/inventory')}
            />

            <Button
              label="Change ingredient"
              onPress={()=>router.push('/scan')}
            />
          </Card>
        </>
      )}

    </Page>
  );
}


