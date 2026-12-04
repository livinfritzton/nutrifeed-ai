import { Platform } from 'react-native';
import { File as ExpoFile } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';

export type Quality='no_visible_concern'|'flagged'|'unreviewed';
export type Animal={animal_type:'dairy_cow';milk_fat_pct?:number;lactation_number?:'first'|'second'|'later';scope_confirmed?:boolean;body_weight_kg:number;milk_yield_liters:number;lactation_stage:'early'|'mid'|'late'};
export type Ingredient={ingredient_id:string;name:string;form:string;dm_fraction?:number;cp_fraction_dm?:number;me_mj_per_kg_dm?:number;ndf_fraction_dm?:number;source?:{type:string;refs:string[]};name_hi?:string;confidence?:string;optimise?:boolean;price?:{typ:number;min:number;max:number;source:{type:string;refs:string[]}};availability?:{months_available:string[];level_by_region:Record<string,string>};nutrients_dm_basis?:Record<string,{typ:number;min:number;max:number}|number>};
export type Item={ingredient_id:string;price_inr_per_kg:number;available_kg:number;quality_status:Quality};
export type Request={animal:Animal;inventory:Item[];budget_inr:number|null;mode:'nominal'|'conservative';language:'en'|'hi'};
export type Result={status:'feasible'|'infeasible'|'invalid';mode:Request['mode'];items:{ingredient_id:string;name:string;kg_as_fed:number;cost_inr:number}[];nutrients:{name:string;unit:string;modeled_value:number;target_min:number|null;target_max:number|null}[];daily_cost_inr:number|null;warnings:string[];sources:string[]};
export type Scan={ingredient_id:string|null;observations:string[];quality_status:Quality};
export const mock=process.env.EXPO_PUBLIC_USE_MOCK==='true';
const base=(process.env.EXPO_PUBLIC_API_URL||'').replace(/\/$/,'');
async function call<T>(path:string,body?:unknown):Promise<T>{if(!base)throw Error('Configure EXPO_PUBLIC_API_URL');const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);try{const multipart=body instanceof FormData;const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:multipart?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:multipart?body:JSON.stringify(body),signal:controller.signal});if(!r.ok)throw Error(`API ${r.status}: ${(await r.text()).slice(0,250)}`);return await r.json();}finally{clearTimeout(timer);}}
const demo:Ingredient[]=[{ingredient_id:'bajra_grain',name:'Bajra',form:'Grain'},{ingredient_id:'moth_bean',name:'Moth bean',form:'Pulse'},{ingredient_id:'crop_residue',name:'Crop residue',form:'Roughage'}];
export type Catalog={version:string;as_of:string;region:string;warning:string;availability_confidence:string;regions:{id:string;name:string;districts:string[]}[];ingredients:Ingredient[]};
export const api={catalog:()=>call<Catalog>('/v1/catalog'),health:()=>mock?Promise.resolve({status:'mock'}):call<{status:string}>('/health'),ingredients:()=>mock?Promise.resolve(demo):call<Catalog>('/v1/catalog').then(x=>x.ingredients),scan:async(uri:string):Promise<Scan>=>{if(mock)return {ingredient_id:null,observations:['Demo only: manual confirmation required'],quality_status:'unreviewed'};return {ingredient_id:null,observations:['Automatic identification unavailable. Manual confirmation required.'],quality_status:'unreviewed'};},requirements:(animal:Animal)=>mock?Promise.resolve({message:'Demo: no validated requirements'}):call<Record<string,unknown>>('/v1/requirements',animal),formulate:async(q:Request):Promise<Result>=>{if(!mock)return call('/v1/formulate',q);return {status:'infeasible',mode:q.mode,items:[],nutrients:[],daily_cost_inr:null,warnings:['Demo mode: no scientific solver connected. No ration generated.'],sources:[]};},explain:(formulation:Result,language:Request['language'])=>mock?Promise.resolve({explanation:'Demo only. No validated ration.'}):call<{summary:string;instructions:string[];warnings:string[]}>('/explain',{formulation,language}).then(r=>({explanation:[r.summary,...r.instructions,...r.warnings].join('\n')}))};


export type QualityObservation = {
  visible_mold: boolean | null;
  unusual_discoloration: boolean | null;
  insect_infestation: boolean | null;
  foreign_material: boolean | null;
  excessive_dampness: boolean | null;
  unusual_odor: boolean | null;
};

export type QualityResult = {
  status: Quality;
  concerns: string[];
  eligible_for_optimization: boolean;
  recommendation: string;
  disclaimer: string;
};

export function assessFeedQuality(
  observation: QualityObservation
): Promise<QualityResult> {
  return call<QualityResult>('/quality/assess', observation);
}

export type VisualGuide = {
  feed: {
    id: string;
    form: string;
    appearance: string;
    size_shape: string;
    colour: string;
    texture_smell: string;
    confused_with: string[];
    how_to_tell_apart: string;
  };
  visible_quality_checks: {
    type: string;
    looks_like: string;
    action: string;
  }[];
  limits: string[];
  needs_farmer_confirmation: boolean;
};

export function getVisualGuide(id: string): Promise<VisualGuide> {
  return call<VisualGuide>(
    "/v1/visual/feed/" + encodeURIComponent(id)
  );
}

export type AICandidate = {
  ingredient_id: string;
  name: string;
  rank: number;
};

export type AIScanResult = Scan & {
  candidates: AICandidate[];
  needs_farmer_confirmation: boolean;
  model: string;
};

export async function identifyFeed(uri: string): Promise<AIScanResult> {
  if (!base) {
    throw new Error('Configure EXPO_PUBLIC_API_URL');
  }

  const form = new FormData();
  let response: Response;

  if (Platform.OS === 'web') {
    const imageResponse = await fetch(uri);
    const blob = await imageResponse.blob();

    form.append('file', blob, 'feed.jpg');

    response = await fetch(base + '/v1/scan', {
      method: 'POST',
      body: form
    });
  } else {
    const file = new ExpoFile(uri);

    if (!file.exists) {
      throw new Error('Selected image not found');
    }

    form.append('file', file as any);

    response = await expoFetch(base + '/v1/scan', {
      method: 'POST',
      body: form
    }) as unknown as Response;
  }

  if (!response.ok) {
    throw new Error(
      `API ${response.status}: ${await response.text()}`
    );
  }

  return response.json();
}
