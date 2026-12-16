import {useRef, useState} from 'react';
import {Alert, Platform, Text, View} from 'react-native';
import {api, decimal, Exercise, format, message, Series} from '../api';
import {useDiary} from '../state';
import {Button, colors, Field, Heading, Page, Sheet, styles} from '../components/ui';

export default function Train(){
  const {plan,state,refresh}=useDiary();
  const [chosen,setChosen]=useState<number>();
  const [selected,setSelected]=useState<Exercise>();
  const [load,setLoad]=useState('');
  const [quantity,setQuantity]=useState('');
  const [side,setSide]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const active=plan.find(d=>d.id===(chosen??state?.planDay))??plan[0];
  const today=state?.sets.filter(s=>s.date===state.date && s.day===active?.id)??[];
  const primary=active?.exercises.filter(e=>!e.optional)??[];
  const extra=active?.exercises.filter(e=>e.optional)??[];

  function history(e:Exercise, previous=false){
    return state?.sets.filter(s=>s.exercise===e.id && (!previous || s.date!==state.date))??[];
  }
  function edit(e:Exercise){
    const last=history(e).at(-1);
    setSelected(e);setError('');setLoad(last?.load?String(last.load):'');setQuantity(last?String(last.quantity):'');setSide(last?.side??'');
  }
  async function task(fn:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{await fn();}catch(err){setError(message(err));}
    finally{lock.current=false;setBusy(false);}
  }
  async function save(){
    if(!selected||!active)return;
    await task(async()=>{
      const weight=load.trim()?decimal(load):0;
      const qty=decimal(quantity);
      if(!Number.isFinite(weight)||!Number.isFinite(qty)||qty<=0)throw new Error('Completá una cantidad válida y, si corresponde, los kilos.');
      await api<Series>('/sets','POST',{day:active.id,exercise:selected.id,load:weight,quantity:qty,side:side||undefined});
      setSelected(undefined);
      await refresh();
    });
  }
  function remove(s:Series){
    const removeSet=()=>void task(async()=>{await api('/sets/'+s.id,'DELETE');await refresh();});
    if(Platform.OS==='web'){if(globalThis.confirm('¿Eliminar este registro?'))removeSet();}
    else Alert.alert('Eliminar registro','¿Querés quitar esta serie del diario?',[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:removeSet}]);
  }
  function seriesText(s:Series,e:Exercise){
    return (s.load?format(s.load)+' kg × ':'')+format(s.quantity)+' '+e.unit+(s.side?' · '+s.side:'');
  }
  function exerciseCard(e:Exercise){
    const last=history(e,true).at(-1);
    const saved=today.filter(s=>s.exercise===e.id || s.exercise===e.alternative?.id);
    return <View key={e.id} style={styles.card}>
      <Text style={styles.title}>{e.name}</Text>
      <Text style={{color:colors.green,fontWeight:'800',fontSize:15}}>{e.target}</Text>
      <Text style={styles.body}>{e.note}</Text>
      {last?<Text style={styles.body}>Último registro · {last.date} · {seriesText(last,e)}</Text>:null}
      {saved.map(s=><View key={s.id} style={[styles.row,{justifyContent:'space-between'}]}>
        <Text style={[styles.label,{flex:1}]}>{s.exercise!==e.id?'Alternativa · ':''}{seriesText(s,s.exercise===e.id?e:e.alternative??e)}</Text>
        <Button quiet label="Eliminar" disabled={busy} onPress={()=>remove(s)}/>
      </View>)}
      <View style={styles.wrap}>
        <Button label={e.unit==='reps'?'Anotar serie':'Anotar bloque'} disabled={!state||busy} onPress={()=>edit(e)}/>
        {e.alternative?<Button label={e.alternative.name} disabled={!state||busy} quiet onPress={()=>edit(e.alternative!)}/>:null}
      </View>
    </View>;
  }

  return <Page>
    <Heading label="RUTINA DE CINCO DÍAS" title="Entrenar"/>
    <View style={styles.wrap}>{plan.map(d=><Button key={d.id} label={d.name} quiet={d.id!==active?.id} onPress={()=>setChosen(d.id)}/>)}</View>
    {active?<View style={{backgroundColor:colors.dark,borderRadius:18,padding:18,gap:6}}>
      <Text style={[styles.eyebrow,{color:colors.lime}]}>{active.name.toUpperCase()} · {active.label.toUpperCase()}</Text>
      <Text style={[styles.title,{color:colors.paper,fontSize:25}]}>{active.title}</Text>
      <Text style={{color:'#D6E3DA',fontSize:15}}>{today.length} registros de este día en tu sesión de hoy.</Text>
    </View>:null}
    {active?.id===4?<Text style={styles.body}>Semana 1 · Probá la prensa con dos series livianas y en un recorrido sin dolor.</Text>:null}
    {active?.id===2?<Text style={styles.body}>Semana 1 · Dos series de goblet y omití la prensa del martes.</Text>:null}
    {primary.map(exerciseCard)}
    {extra.length?<Text accessibilityRole="header" style={styles.title}>Extras si tenés tiempo</Text>:null}
    {extra.map(exerciseCard)}
    {error&&!selected?<Text style={styles.error} accessibilityRole="alert">{error}</Text>:null}
    {selected?<Sheet title={selected.name} onClose={()=>{if(!lock.current){setSelected(undefined);setError('');}}}>
      <Text style={styles.body}>{selected.target} · {selected.note}</Text>
      {selected.unit!=='min'?<Field label="Carga (kg)" keyboardType="decimal-pad" value={load} onChangeText={setLoad} placeholder="0 si es sin carga o peso corporal"/>:null}
      <Field label={selected.unit==='reps'?'Repeticiones':selected.unit==='min'?'Minutos':'Metros'} keyboardType={selected.unit==='reps'?'number-pad':'decimal-pad'} value={quantity} onChangeText={setQuantity}/>
      {selected.unit!=='min'?<View style={styles.wrap}>{[['','Sin lado'],['izquierda','Izquierda'],['derecha','Derecha'],['ambos','Ambos lados']].map(([value,label])=><Button key={label} label={label} quiet={side!==value} onPress={()=>setSide(value)}/>)}</View>:null}
      <Text style={styles.body}>Para comparar sesiones, registrá la carga siempre de la misma forma. En mancuernas usá kilos por mano.</Text>
      {error?<Text style={styles.error} accessibilityRole="alert">{error}</Text>:null}
      <Button label={busy?'Guardando…':'Guardar registro'} disabled={busy} onPress={()=>void save()}/>
    </Sheet>:null}
  </Page>;
}
