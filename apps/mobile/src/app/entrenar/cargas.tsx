import {Text} from 'react-native';
import {cargas} from '../../data/guia';
import {fonts, Heading, Page, Section, styles, Tip} from '../../components/ui';

/** Guía para progresar en cargas cuidando la rodilla. */
export default function Loads() {
  const [first, second, rest] = cargas.sections;
  return (
    <Page back={{label: 'Semana', href: '/entrenar'}}>
      <Heading title="Cargas y rodilla" subtitle="Cómo progresar sin pasarte" />
      <Section {...first} />
      <Section {...second} />
      <Tip {...cargas.highlight} tone="dark" />
      <Section {...rest} />
      <Tip {...cargas.knee} />
      <Text style={[styles.body, {fontFamily: fonts.bold}]}>{cargas.urgent}</Text>
    </Page>
  );
}
