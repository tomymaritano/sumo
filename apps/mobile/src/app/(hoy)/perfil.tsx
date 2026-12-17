import {router} from 'expo-router';
import {useDiary} from '../../state';
import {Heading, Page} from '../../components/ui';
import {ProfileForm} from '../../components/ProfileForm';

/** Editar objetivo y datos; al guardar, la meta se vuelve a calcular. */
export default function EditProfile() {
  const {state} = useDiary();
  return (
    <Page back={{label: 'Tu meta', href: '/meta'}}>
      <Heading title="Tus datos" subtitle="Al guardar, la meta se vuelve a calcular" />
      <ProfileForm
        key={state?.profile?.adjusted ?? 'nuevo'}
        initial={state?.profile}
        submitLabel="Guardar"
        onSaved={() => router.back()}
      />
    </Page>
  );
}
