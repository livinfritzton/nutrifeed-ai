import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import {
  api, Ingredient, Item, Quality,
  QualityObservation, QualityResult, assessFeedQuality
} from '../src/api';
import { Page, Card, T, Field, Button, useApp } from '../src/ui';

const questions: {key: keyof QualityObservation; label: string}[] = [
  {key: 'visible_mold', label: 'Visible mould'},
  {key: 'unusual_discoloration', label: 'Unusual discoloration'},
  {key: 'insect_infestation', label: 'Insect infestation'},
  {key: 'foreign_material', label: 'Foreign materials'},
  {key: 'excessive_dampness', label: 'Excessive dampness'},
  {key: 'unusual_odor', label: 'Unusual smell'}
];

const emptyChecks = (): QualityObservation => ({
  visible_mold: null,
  unusual_discoloration: null,
  insect_infestation: null,
  foreign_material: null,
  excessive_dampness: null,
  unusual_odor: null
});

export default function Inventory() {
  const a = useApp();

  const [id, I] = useState(a.selected || '');
  const [price, P] = useState('');
  const [qty, Q] = useState('');
  const [search, S] = useState('');
  const [expanded, X] = useState(!a.selected);
  const [checks, C] = useState(emptyChecks());
  const [assessment, A] = useState<QualityResult | null>(null);
  const [busy, B] = useState(false);
  const [error, E] = useState('');

  const ingredients: Ingredient[] = a.ingredients;

  const selected = ingredients.find(
    x => x.ingredient_id === id
  );

  const quality: Quality = assessment?.status || 'unreviewed';

  const load = async () => {
    try {
      const items = await api.ingredients();
      a.setIngredients(items);
      const current = items.find(x => x.ingredient_id === id);
      if (current?.price) P(String(current.price.typ));
    } catch (e) {
      E(String(e));
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = ingredients.filter(x =>
    x.optimise !== false &&
    `${x.name} ${x.name_hi || ''} ${x.form}`
      .toLowerCase().includes(search.toLowerCase())
  );

  function selectIngredient(x: Ingredient) {
    I(x.ingredient_id);
    P(x.price ? String(x.price.typ) : '');
    Q('');
    C(emptyChecks());
    A(null);
    X(false);
    E('');
  }

  async function assess() {
    B(true);
    E('');
    A(null);

    try {
      A(await assessFeedQuality(checks));
    } catch (e) {
      E(String(e));
    } finally {
      B(false);
    }
  }

  function save() {
    if (!selected || selected.optimise === false) return;

    a.setInventory([
      ...a.inventory.filter((x: Item) => x.ingredient_id !== id),
      {
        ingredient_id: id,
        price_inr_per_kg: Number(price),
        available_kg: Number(qty),
        quality_status: quality
      }
    ]);

    a.setResult(null);
    a.setSelected('');
    I('');
    P('');
    Q('');
    C(emptyChecks());
    A(null);
    X(true);
  }

  const eligible = a.inventory.filter(
    (x: Item) => x.quality_status === 'no_visible_concern'
  ).length;

  return (
    <Page title="Feed inventory">

      <Card>
        <Text style={{fontSize:24,fontWeight:'800',color:'#14532D'}}>
          {a.inventory.length} ingredients
        </Text>
        <T>{eligible} passed preliminary screening</T>
        <T>{a.inventory.length - eligible} excluded or unreviewed</T>
      </Card>

      <Card>
        <Text style={{fontSize:20,fontWeight:'700'}}>
          {a.t("Select ingredient")}
        </Text>

        <Button
          label={selected?.name || 'Choose an ingredient'}
          disabled={busy}
          onPress={() => X(!expanded)}
        />

        {expanded && (
          <>
            <TextInput
              placeholder={a.t("Search bajra, moth bean, straw...")}
              value={search}
              onChangeText={S}
              style={{
                borderWidth:1,
                borderColor:'#CBD5E1',
                borderRadius:12,
                padding:14,
                fontSize:16
              }}
            />

            <T>{filtered.length} matching ingredients</T>

            {filtered.map(x => (
              <TouchableOpacity
                key={x.ingredient_id}
                disabled={busy}
                onPress={() => selectIngredient(x)}
                style={{
                  padding:14,
                  borderRadius:12,
                  backgroundColor:'#F0FDF4',
                  borderWidth:1,
                  borderColor:'#BBF7D0'
                }}
              >
                <Text style={{fontWeight:'700',color:'#14532D'}}>
                  {x.name}
                </Text>
                <T>{x.form}</T>
                <T>
                  {x.price
                    ? `Reference price: INR ${x.price.typ}/kg`
                    : 'Enter local price'}
                </T>
              </TouchableOpacity>
            ))}
          </>
        )}
      </Card>

      {selected && (
        <>
          <Card>
            <Text style={{fontSize:20,fontWeight:'700'}}>
              {a.t("Price and availability")}
            </Text>

            <T>Reference prices are indicative. Confirm locally.</T>

            <Field label="Price (INR/kg)" value={price} onChange={P}/>
            <Field label="Available kg/day" value={qty} onChange={Q}/>
          </Card>

          <Card>
            <Text style={{fontSize:20,fontWeight:'700'}}>
              {a.t("Quality assessment")}
            </Text>

            <T>Inspect the feed and answer each question.</T>

            {questions.map(q => (
              <View key={q.key} style={{gap:8,marginBottom:8}}>
                <T>{q.label}</T>

                <View style={{flexDirection:'row',gap:8}}>
                  {[
                    {label:'Yes',value:true},
                    {label:'No',value:false},
                    {label:'Unsure',value:null}
                  ].map(option => {
                    const active = checks[q.key] === option.value;

                    return (
                      <TouchableOpacity
                        key={a.t(option.label)}
                        disabled={busy}
                        onPress={() => {
                          C(old => ({
                            ...old,
                            [q.key]: option.value
                          }));
                          A(null);
                        }}
                        style={{
                          flex:1,
                          padding:12,
                          borderRadius:10,
                          borderWidth:1,
                          borderColor:active ? '#14532D' : '#CBD5E1',
                          backgroundColor:active ? '#14532D' : '#FFFFFF'
                        }}
                      >
                        <Text style={{
                          textAlign:'center',
                          fontWeight:'700',
                          color:active ? '#FFFFFF' : '#334155'
                        }}>
                          {a.t(option.label)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            <Button
              label={busy ? 'Assessing...' : 'Assess feed quality'}
              disabled={busy}
              onPress={assess}
            />

            {assessment && (
              <View style={{
                padding:16,
                borderRadius:12,
                gap:8,
                backgroundColor:
                  quality === 'flagged' ? '#FEE2E2' :
                  quality === 'unreviewed' ? '#FEF3C7' : '#DCFCE7'
              }}>
                <Text style={{fontWeight:'800',fontSize:18}}>
                  {quality === 'flagged'
                    ? 'Quality concerns detected'
                    : quality === 'unreviewed'
                    ? 'Assessment incomplete'
                    : 'No reported quality concerns'}
                </Text>

                <T>{assessment.recommendation}</T>

                {assessment.concerns.map(x => (
                  <T key={x}>{x}</T>
                ))}

                <T>{assessment.disclaimer}</T>
              </View>
            )}

            <Button
              label="Save ingredient"
              disabled={
                busy || !assessment ||
                selected.optimise === false ||
                !price.trim() || !qty.trim() ||
                !Number.isFinite(Number(price)) ||
                !Number.isFinite(Number(qty)) ||
                Number(price) < 0 || Number(qty) <= 0
              }
              onPress={save}
            />
          </Card>
        </>
      )}

      {a.inventory.map((x: Item) => (
        <Card key={x.ingredient_id}>
          <Text style={{fontSize:18,fontWeight:'800'}}>
            {ingredients.find(i =>
              i.ingredient_id === x.ingredient_id
            )?.name || x.ingredient_id}
          </Text>

          <T>INR {x.price_inr_per_kg}/kg</T>
          <T>{x.available_kg} kg/day available</T>

          <Text style={{
            fontWeight:'700',
            color:x.quality_status === 'no_visible_concern'
              ? '#166534' : '#B91C1C'
          }}>
            {x.quality_status === 'no_visible_concern'
              ? 'Preliminary screening passed'
              : 'Excluded from formulation'}
          </Text>

          <Button label="Edit" disabled={busy} onPress={() => {
            I(x.ingredient_id);
            P(String(x.price_inr_per_kg));
            Q(String(x.available_kg));
            C(emptyChecks());
            A(null);
            X(false);
          }}/>

          <Button label="Remove" onPress={() => {
            a.setInventory(a.inventory.filter(
              (y: Item) => y.ingredient_id !== x.ingredient_id
            ));
            a.setResult(null);
          }}/>
        </Card>
      ))}

      <Card>
        <Field
          label="Optional daily budget (INR)"
          value={a.budget}
          onChange={(value: string) => {
            a.setBudget(value);
            a.setResult(null);
          }}
        />

        <Button
          label="Continue to formulation"
          disabled={eligible === 0}
          onPress={() => router.push('/formulate')}
        />
      </Card>

      {!!error && (
        <Card>
          <T>{error}</T>
          <Button label="Retry catalogue" onPress={load}/>
        </Card>
      )}

    </Page>
  );
}

