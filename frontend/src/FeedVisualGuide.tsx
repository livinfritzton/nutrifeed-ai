import React, {useEffect, useState} from 'react';
import {Text, View, ActivityIndicator} from 'react-native';
import {getVisualGuide, VisualGuide} from './api';
import {Card, T} from './ui';

export default function FeedVisualGuide({id}: {id: string}) {
  const [data, setData] = useState<VisualGuide|null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setData(null);
    setError('');

    getVisualGuide(id)
      .then(x => {if(active) setData(x)})
      .catch(() => {
        if(active) setError('Visual reference unavailable.')
      })
      .finally(() => {if(active) setLoading(false)});

    return () => {active = false};
  }, [id]);

  if(loading) return <ActivityIndicator color="#14532D"/>;
  if(error) return <Card><T>{error}</T></Card>;
  if(!data) return null;

  const f = data.feed;

  return (
    <>
      <Card>
        <Text style={{fontSize:22,fontWeight:'800',color:'#14532D'}}>
          Visual identification guide
        </Text>

        {[
          ['Appearance',f.appearance],
          ['Size and shape',f.size_shape],
          ['Colour',f.colour],
          ['Texture and smell reference',f.texture_smell],
          ['Similar ingredients',f.confused_with.join(', ').replace(/_/g,' ')],
          ['How to distinguish',f.how_to_tell_apart]
        ].map(([label,value]) => (
          <View key={label} style={{gap:4,padding:10,backgroundColor:'#F0FDF4',borderRadius:10}}>
            <Text style={{fontWeight:'700',color:'#14532D'}}>{label}</Text>
            <T>{value}</T>
          </View>
        ))}

        <T>Compare these reference characteristics with your sample. Farmer confirmation is required.</T>
      </Card>

      <Card>
        <Text style={{fontSize:22,fontWeight:'800',color:'#14532D'}}>
          Ingredient-specific quality checks
        </Text>

        {data.visible_quality_checks.map((q,j) => (
          <View key={j} style={{
            padding:12,
            borderRadius:12,
            gap:6,
            backgroundColor:q.action==='exclude'?'#FEE2E2':q.action==='review'?'#FEF3C7':'#F1F5F9'
          }}>
            <Text style={{fontWeight:'800',fontSize:16}}>
              {q.type.replace(/_/g,' ').toUpperCase()}
            </Text>
            <T>{q.looks_like}</T>
            <Text style={{fontWeight:'700'}}>
              {q.action==='exclude'?'If observed: exclude until reviewed':q.action==='review'?'If observed: seek further assessment':'Reference information'}
            </Text>
          </View>
        ))}

        <T>These are possible defects to inspect, not defects automatically detected in your photograph.</T>

        {data.limits.map((x,j)=><T key={j}>{x}</T>)}
      </Card>
    </>
  );
}
