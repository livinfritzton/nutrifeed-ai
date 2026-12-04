import React from 'react';
import {Text,View} from 'react-native';
import {router} from 'expo-router';
import {Result} from '../../src/api';
import {Page,Card,T,Button,useApp} from '../../src/ui';

const dictionary = {
  en: {
    title:'Feed advisory',
    empty:'Create a formulation first.',
    ready:'Your candidate feed plan',
    cost:'Estimated daily feed cost',
    quantity:'Daily ingredient quantities',
    kg:'kg/day',
    nutrition:'Modeled nutritional values',
    warning:'Scientific warnings and references',
    review:'Consult an animal nutrition expert before feeding.',
    failed:'No feasible formulation. Review inventory, prices and budget.',
    note:'Reference estimates only. Actual feed quality and nutrient levels may vary.',
    back:'View formulation',
    instructions:[
      'Review the ingredient quantities with an animal nutrition expert.',
      'Use only ingredients that have completed preliminary quality screening.',
      'Confirm local ingredient prices and availability.',
      'Do not treat this candidate plan as a certified feeding recommendation.'
    ]
  },
  ta: {
    title:'தீவன ஆலோசனை',
    empty:'முதலில் தீவனத் திட்டத்தை உருவாக்கவும்.',
    ready:'உங்கள் முன்மாதிரி தீவனத் திட்டம்',
    cost:'மதிப்பிடப்பட்ட தினசரி தீவனச் செலவு',
    quantity:'தினசரி தீவனப் பொருட்களின் அளவு',
    kg:'கிலோ/நாள்',
    nutrition:'மதிப்பிடப்பட்ட ஊட்டச்சத்து அளவுகள்',
    warning:'அறிவியல் எச்சரிக்கைகள் மற்றும் ஆதாரங்கள்',
    review:'தீவனம் வழங்கும் முன் கால்நடை ஊட்டச்சத்து நிபுணரை அணுகவும்.',
    failed:'பொருத்தமான திட்டம் கிடைக்கவில்லை. இருப்பு, விலை மற்றும் பட்ஜெட்டை சரிபார்க்கவும்.',
    note:'இவை மதிப்பீடுகள் மட்டுமே. உண்மையான தீவனத் தரமும் ஊட்டச்சத்து அளவுகளும் மாறுபடலாம்.',
    back:'தீவனத் திட்டத்தைப் பார்க்கவும்',
    instructions:[
      'தீவனப் பொருட்களின் அளவை ஊட்டச்சத்து நிபுணருடன் சரிபார்க்கவும்.',
      'ஆரம்பத் தர மதிப்பீடு செய்யப்பட்ட பொருட்களை மட்டும் பயன்படுத்தவும்.',
      'உள்ளூர் விலை மற்றும் இருப்பை உறுதிப்படுத்தவும்.',
      'இந்த மாதிரித் திட்டத்தை சான்றளிக்கப்பட்ட தீவனப் பரிந்துரையாகக் கருத வேண்டாம்.'
    ]
  },
  hi: {
    title:'चारा सलाह',
    empty:'पहले चारा योजना बनाएं।',
    ready:'आपकी प्रस्तावित चारा योजना',
    cost:'अनुमानित दैनिक चारा लागत',
    quantity:'दैनिक सामग्री की मात्रा',
    kg:'किलो/दिन',
    nutrition:'अनुमानित पोषक तत्व',
    warning:'वैज्ञानिक चेतावनियां और संदर्भ',
    review:'पशु को खिलाने से पहले पशु पोषण विशेषज्ञ से सलाह लें।',
    failed:'उपयुक्त योजना उपलब्ध नहीं है। भंडार, कीमत और बजट जांचें।',
    note:'ये केवल संदर्भ अनुमान हैं। वास्तविक गुणवत्ता और पोषक तत्व अलग हो सकते हैं।',
    back:'चारा योजना देखें',
    instructions:[
      'सामग्री की मात्रा पशु पोषण विशेषज्ञ से जांच करवाएं।',
      'केवल प्रारंभिक गुणवत्ता जांच पूरी करने वाली सामग्री का उपयोग करें।',
      'स्थानीय कीमत और उपलब्धता की पुष्टि करें।',
      'इस प्रस्तावित योजना को प्रमाणित आहार सिफारिश न मानें।'
    ]
  }
};

export default function Advisory(){
  const a=useApp();
  const r:Result|null=a.result;
  const lang=a.language as keyof typeof dictionary;
  const d=dictionary[lang]||dictionary.en;

  return (
    <Page title={d.title}>
      {!r?(
        <Card>
          <T>{d.empty}</T>
          <Button label="Create feed plan"
            onPress={()=>router.push('/formulate')}/>
        </Card>
      ):r.status!=='feasible'?(
        <Card>
          <T>{d.failed}</T>
          {r.warnings.map((x,i)=><T key={i}>{x}</T>)}
          <Button label="Modify inventory"
            onPress={()=>router.push('/inventory')}/>
        </Card>
      ):(
        <>
          <Card>
            <Text style={{
              fontSize:24,fontWeight:'800',color:'#14532D'
            }}>{d.ready}</Text>

            <T>{d.cost}</T>
            <Text style={{
              fontSize:34,fontWeight:'800',color:'#166534'
            }}>
              {r.daily_cost_inr==null?'--':
                'INR '+r.daily_cost_inr.toFixed(2)}
            </Text>
            <T>{d.note}</T>
          </Card>

          <Card>
            <Text style={{fontSize:21,fontWeight:'800'}}>
              {d.quantity}
            </Text>

            {r.items.map((x,i)=>{
              const ingredient=a.ingredients.find(
                (v:any)=>v.ingredient_id===x.ingredient_id
              );
              const name=lang==='hi'
                ?ingredient?.name_hi||x.name:x.name;

              return (
                <View key={i} style={{
                  padding:14,borderRadius:12,
                  backgroundColor:'#F0FDF4',gap:5
                }}>
                  <Text style={{fontWeight:'700',fontSize:17}}>
                    {name}
                  </Text>
                  <Text style={{
                    fontSize:24,fontWeight:'800',color:'#166534'
                  }}>
                    {x.kg_as_fed.toFixed(2)} {d.kg}
                  </Text>
                </View>
              );
            })}
          </Card>

          <Card>
            <Text style={{fontSize:21,fontWeight:'800'}}>
              {d.nutrition}
            </Text>

            {r.nutrients.map((x,i)=>(
              <T key={i}>
                {x.name}: {x.modeled_value.toFixed(2)} {x.unit}
              </T>
            ))}
          </Card>

          <Card>
            {d.instructions.map((x,i)=>(
              <View key={i} style={{
                flexDirection:'row',gap:12,alignItems:'flex-start'
              }}>
                <Text style={{
                  color:'#166534',fontSize:18,fontWeight:'800'
                }}>{i+1}.</Text>
                <View style={{flex:1}}><T>{x}</T></View>
              </View>
            ))}
          </Card>

          <Card>
            <Text style={{fontSize:20,fontWeight:'800'}}>
              {d.warning}
            </Text>
            {r.warnings.map((x,i)=><T key={'w'+i}>{x}</T>)}
            {r.sources.map((x,i)=><T key={'s'+i}>{x}</T>)}
            <T>{d.review}</T>
          </Card>

          <Button label={d.back}
            onPress={()=>router.push('/results')}/>
        </>
      )}
    </Page>
  );
}
