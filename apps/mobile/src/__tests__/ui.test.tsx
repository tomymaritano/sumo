import {fireEvent, render, screen} from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import {Button, Chip, Field, ProgressBar} from '../components/ui';

jest.mock('../state', () => ({useDiary: () => ({})}));

describe('Button', () => {
  it('calls onPress with a haptic tap', async () => {
    const onPress = jest.fn();
    await render(<Button label="Guardar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', {name: 'Guardar'}));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });

  it('blocks presses and reports busy while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Guardar" onPress={onPress} loading />);
    const button = screen.getByRole('button', {name: 'Guardar'});
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('Chip', () => {
  it('exposes its selected state', async () => {
    await render(<Chip label="Reps" active onPress={() => {}} />);
    expect(screen.getByRole('button', {name: 'Reps'})).toBeSelected();
  });
});

describe('Field', () => {
  it('shows the validation error instead of the hint', async () => {
    await render(<Field label="Peso" hint="En kg" error="El peso va entre 30 y 300 kg." />);
    expect(screen.getByText('El peso va entre 30 y 300 kg.')).toBeOnTheScreen();
    expect(screen.queryByText('En kg')).toBeNull();
  });

  it('forwards typing', async () => {
    const onChangeText = jest.fn();
    await render(<Field label="Peso" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Peso'), '80,5');
    expect(onChangeText).toHaveBeenCalledWith('80,5');
  });
});

describe('ProgressBar', () => {
  it('clamps and reports progress for screen readers', async () => {
    await render(<ProgressBar value={1.4} label="Proteína" />);
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({now: 100});
  });
});
