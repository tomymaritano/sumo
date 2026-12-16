import {useRef, useState} from 'react';
import {Text, View} from 'react-native';
import {Answer, api, message} from '../api';
import {useDiary} from '../state';
import {Button, colors, Field, Heading, Page, styles} from '../components/ui';

const prompts=['¿Mejoré en el press inclinado?','¿Cuánta proteína me falta hoy?','¿Cómo viene mi semana?','¿Qué hago en vez de dominadas si llego cansado?'];
type Reply={question:string; response?:Answer; error?:string};
export default function Chat(){
  const {state}=useDiary();
  const [question,setQuestion]=useState('');
  const [replies,setReplies]=useState<Reply[]>([]);
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  async function send(text:string){
    const q=text.trim();
    if(!q||lock.current)return;
    setQuestion('');lock.current=true;setBusy(true);
    try{
      const response=await api<Answer>('/chat','POST',{question:q});
      setReplies(prev=>[{question:q,response},...prev]);
    }catch(err){setReplies(prev=>[{question:q,error:message(err)},...prev]);}
    finally{lock.current=false;setBusy(false);}
  }
  return <Page>
    <Heading label="TU HISTORIAL" title="Preguntá por tu progreso"><Text style={styles.body}>{state?.aiEnabled?'El asistente puede consultar los resúmenes de tu diario.':'Modo local para consultar series, comidas y tu rutina.'}</Text></Heading>
    <View style={styles.wrap}>{prompts.map(p=><Button key={p} label={p} quiet disabled={!state||busy} onPress={()=>void send(p)}/>)}</View>
    <View style={styles.card}>
      <Field label="Tu pregunta" value={question} onChangeText={setQuestion} maxLength={600} multiline placeholder="Ej. ¿Cuántas series hice esta semana?"/>
      <Button label={busy?'Consultando…':'Enviar pregunta'} disabled={!state||busy||!question.trim()} onPress={()=>void send(question)}/>
    </View>
    {replies.map(({question:q,response,error},i)=><View key={replies.length-i} style={styles.card}>
      <Text style={styles.label}>{q}</Text>
      {error?<Text style={styles.error} accessibilityRole="alert">{error}</Text>:<>
        <Text style={[styles.eyebrow,{color:colors.green}]}>{response?.mode==='ai'?'ASISTENTE':response?.mode==='local-fallback'?'RESPUESTA LOCAL · IA SIN CONEXIÓN':'RESPUESTA LOCAL'}</Text>
        <Text accessibilityLiveRegion="polite" style={styles.body}>{response?.answer}</Text>
      </>}
    </View>)}
  </Page>;
}
