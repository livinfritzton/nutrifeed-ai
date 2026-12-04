import React,{useEffect,useState} from 'react';
import {Image,Text,TextInput,View,ActivityIndicator} from 'react-native';
import * as Picker from 'expo-image-picker';
import {router} from 'expo-router';
import {api,Ingredient,identifyFeed,AIScanResult} from '../../src/api';
import {Page,Card,T,Button,useApp} from '../../src/ui';

export default function Scan(){
  const a=useApp();
  const [error,E]=useState('');
  const [search,S]=useState('');
  const [loading,L]=useState(false);
  const [busy,B]=useState(false);
  const [prediction,P]=useState<AIScanResult|null>(null);

  async function load(){
    L(true);
    E('');
    try{
      a.setIngredients(await api.ingredients());
    }catch(e){
      E(String(e));
    }finally{
      L(false);
    }
  }

  useEffect(()=>{load()},[]);

  async function pick(camera:boolean){
    E('');
    try{
      const p=camera
        ?await Picker.requestCameraPermissionsAsync()
        :await Picker.requestMediaLibraryPermissionsAsync();

      if(!p.granted)throw Error('Permission denied');

      const r=camera
        ?await Picker.launchCameraAsync({quality:.7})
        :await Picker.launchImageLibraryAsync({quality:.7});

      if(!r.canceled){
        a.setUri(r.assets[0].uri);
        a.setSelected('');
        a.setScan(null);
        P(null);
      }
    }catch(e){
      E(String(e));
    }
  }

  async function analyze(){
    if(!a.uri || busy)return;
    B(true);
    E('');
    P(null);
    try{
      P(await identifyFeed(a.uri));
    }catch(e){
      E('AI analysis failed. '+String(e));
    }finally{
      B(false);
    }
  }

  function confirm(id:string){
    a.setSelected(id);
    a.setScan(prediction);
    router.push('/analysis');
  }

  const filtered:Ingredient[]=a.ingredients.filter(
    (x:Ingredient)=>
      (x.name+' '+x.form+' '+(x.name_hi||''))
      .toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <Page title="AI Feed Scanner">

      <Card>
        <Text style={{fontSize:24,fontWeight:'800',color:'#14532D'}}>
          Intelligent Feed Identification
        </Text>

        <T>Capture or upload a feed photograph for AI-assisted visual matching.</T>

        <Button label="Camera" disabled={busy} onPress={()=>pick(true)}/>
        <Button label="Gallery" disabled={busy} onPress={()=>pick(false)}/>

        {!!a.uri&&(
          <>
            <Image source={{uri:a.uri}} style={{
              height:250,borderRadius:16,width:'100%'
            }}/>

            <Button
              label={busy?'Analyzing feed...':'Analyze Feed with AI'}
              disabled={busy}
              onPress={analyze}
            />

            {busy&&(
              <View style={{padding:20,alignItems:'center'}}>
                <ActivityIndicator size="large" color="#15803D"/>
                <T>Comparing image with reference ingredients...</T>
              </View>
            )}

            <Button label="Remove photo" disabled={busy} onPress={()=>{
              a.setUri('');
              a.setScan(null);
              P(null);
            }}/>
          </>
        )}

        <T>Experimental AI matching. Photographs cannot establish nutrient content or feed safety.</T>
      </Card>

      {prediction&&(
        <Card>
          <Text style={{fontSize:22,fontWeight:'800',color:'#14532D'}}>
            AI Suggested Matches
          </Text>

          <T>Powered by CLIP ViT-B/32</T>
          <T>Confirm the correct ingredient before continuing.</T>

          {prediction.candidates.map(c=>(
            <View key={c.ingredient_id} style={{
              padding:14,
              borderRadius:12,
              backgroundColor:'#F0FDF4',
              marginVertical:5
            }}>
              <Text style={{fontSize:13,color:'#15803D',fontWeight:'700'}}>
                MATCH #{c.rank}
              </Text>
              <Text style={{fontSize:19,fontWeight:'700',color:'#14532D'}}>
                {c.name}
              </Text>
              <Button label="Confirm Ingredient" onPress={()=>confirm(c.ingredient_id)}/>
            </View>
          ))}

          {!prediction.candidates.length&&(
            <T>No suitable candidate returned. Please identify manually.</T>
          )}

          <T>Rankings are experimental matches, not verified confidence scores.</T>
        </Card>
      )}

      {!!error&&(
        <Card>
          <T>{error}</T>
        </Card>
      )}

      <Card>
        <Text style={{fontSize:22,fontWeight:'800',color:'#14532D'}}>
          Manual Identification
        </Text>

        <TextInput
          value={search}
          onChangeText={S}
          placeholder="Search bajra, moth bean, straw..."
          placeholderTextColor="#64748B"
          style={{
            borderWidth:1,borderColor:'#CBD5E1',
            borderRadius:12,padding:14,fontSize:16,
            color:'#1E293B'
          }}
        />

        <T>{filtered.length} reference ingredients found</T>

        {loading&&<ActivityIndicator color="#15803D"/>}

        {filtered.map(i=>(
          <Button
            key={i.ingredient_id}
            label={i.name}
            disabled={busy}
            onPress={()=>{
              a.setSelected(i.ingredient_id);
              a.setScan(null);
              router.push('/analysis');
            }}
          />
        ))}

        {!loading&&!filtered.length&&(
          <T>No matching ingredients found.</T>
        )}

        <Button label="Refresh catalogue" onPress={load}/>
      </Card>
    </Page>
  );
}
