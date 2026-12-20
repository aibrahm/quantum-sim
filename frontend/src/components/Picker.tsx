import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';

interface PickerProps {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (value: string) => void;
  light?: boolean;
}

export function Picker({ label, value, options, onChange, light }: PickerProps) {
  return (
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger className="picker" aria-label={label}>
        <Select.Value />
        <Select.Icon asChild><ChevronDown size={16} aria-hidden /></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="picker-menu" data-light={light} position="popper"
          align="start" sideOffset={6} collisionPadding={12}>
          <Select.ScrollUpButton><ChevronUp size={16} /></Select.ScrollUpButton>
          <Select.Viewport>
            {Object.entries(options).map(([key, text]) => (
              <Select.Item key={key} value={key} className="picker-item">
                <Select.ItemText>{text}</Select.ItemText>
                <Select.ItemIndicator><Check size={16} aria-hidden /></Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton><ChevronDown size={16} /></Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
