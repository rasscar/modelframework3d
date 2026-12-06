import { PaletteSpec } from '../../engine/palettes';
import { TimelineState } from '../../engine/TimelineContext';
import { CompositionConfig, MaterialPbrConfig } from '../../schema/types';

export interface Object3DComponentProps {
  timeline: TimelineState;
  composition: CompositionConfig;
  palette: PaletteSpec;
  materialPbr: MaterialPbrConfig;
  wireframeDebug?: boolean;
}
