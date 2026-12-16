import {Image, ImageProps} from 'expo-image';
import {cssInterop} from 'nativewind';

// NativeWind only maps className on components it knows; register expo-image.
const StyledImage = cssInterop(Image, {className: 'style'});

/** A mirror photo from the device, filling its box with a short fade-in. */
export function PhotoImage({className, ...props}: Readonly<ImageProps & {className?: string}>) {
  return <StyledImage contentFit="cover" transition={150} {...props} className={className} />;
}
