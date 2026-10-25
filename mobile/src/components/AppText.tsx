import { Text, type TextProps } from "react-native";
import { colors, textStyles, type TextVariant } from "../theme";

type Props = TextProps & {
  variant?: TextVariant;
  color?: keyof typeof colors;
};

export function AppText({ variant = "body", color = "text", style, ...rest }: Props) {
  return <Text {...rest} style={[textStyles[variant], { color: colors[color] }, style]} />;
}
