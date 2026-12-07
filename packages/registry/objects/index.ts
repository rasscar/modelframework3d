import React from 'react';
import { Object3DId } from '../../schema/enums';
import { BarChart3D } from './bar_chart_3d';
import { CoinStack3D } from './coin_stack';
import { DeskWood3D } from './desk_wood';
import { DeviceMockup3D } from './device_mockup';
import { Extruded3DText } from './extruded_3d_text';
import { FloatingGlassCards3D } from './floating_glass_cards';
import { FunnelPyramid3D } from './funnel_pyramid';
import { GeometricCluster3D } from './geometric_cluster';
import { GlobeNetwork3D } from './globe_network';
import { GltfModel3D } from './gltf_model';
import { GridFloorHorizon3D } from './grid_floor_horizon';
import { LayeredStack3D } from './layered_stack';
import { LineRibbon3D } from './line_ribbon_3d';
import { NodeEdgeGraph3D } from './node_edge_graph';
import { ParticleField3D } from './particle_field';
import { PieDonutRing3D } from './pie_donut_ring';
import { ScatterCloud3D } from './scatter_cloud_3d';
import { SpeechBubble3D } from './speech_bubble_3d';
import { TimelineTrack3D } from './timeline_track';
import { Object3DComponentProps } from './types';

export * from './types';
export { LabelPlane } from './labelPlane';
export { BarChart3D } from './bar_chart_3d';
export { PieDonutRing3D } from './pie_donut_ring';
export { LineRibbon3D } from './line_ribbon_3d';
export { ScatterCloud3D } from './scatter_cloud_3d';
export { GlobeNetwork3D } from './globe_network';
export { NodeEdgeGraph3D } from './node_edge_graph';
export { LayeredStack3D } from './layered_stack';
export { TimelineTrack3D } from './timeline_track';
export { FunnelPyramid3D } from './funnel_pyramid';
export { Extruded3DText } from './extruded_3d_text';
export { FloatingGlassCards3D } from './floating_glass_cards';
export { DeviceMockup3D } from './device_mockup';
export { GridFloorHorizon3D } from './grid_floor_horizon';
export { ParticleField3D } from './particle_field';
export { GeometricCluster3D } from './geometric_cluster';

export type Object3DRenderer = React.FC<Object3DComponentProps>;

export const OBJECT_3D_COMPONENTS: Record<Object3DId, Object3DRenderer> = {
  bar_chart_3d: BarChart3D,
  pie_donut_ring: PieDonutRing3D,
  line_ribbon_3d: LineRibbon3D,
  scatter_cloud_3d: ScatterCloud3D,
  globe_network: GlobeNetwork3D,
  node_edge_graph: NodeEdgeGraph3D,
  layered_stack: LayeredStack3D,
  timeline_track: TimelineTrack3D,
  funnel_pyramid: FunnelPyramid3D,
  extruded_3d_text: Extruded3DText,
  floating_glass_cards: FloatingGlassCards3D,
  device_mockup: DeviceMockup3D,
  grid_floor_horizon: GridFloorHorizon3D,
  particle_field: ParticleField3D,
  geometric_cluster: GeometricCluster3D,
  coin_stack: CoinStack3D,
  desk_wood: DeskWood3D,
  speech_bubble_3d: SpeechBubble3D,
  gltf_model: GltfModel3D,
};
