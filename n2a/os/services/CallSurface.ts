import type {ComponentType} from 'react';
import {create} from 'zustand';

/** Optional phone transport UI. App routing stays independent of the environment. */
export const useCallSurface=create<{renderer?:ComponentType;hasSession:boolean;active:boolean;pageMounted:boolean}>(()=>({hasSession:false,active:false,pageMounted:false}));
export function configureCallSurface(renderer:ComponentType){useCallSurface.setState({renderer});}
