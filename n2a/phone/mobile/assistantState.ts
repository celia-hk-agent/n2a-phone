import {create} from 'zustand';
import {KeyboardService} from '../../os/keyboard/KeyboardService';
import {LockScreenService} from '../../os/LockScreenService';
import {SystemShadeService} from '../../os/SystemShadeService';
import {TaskManager} from '../../os/TaskManager';
import {BackDispatcher} from '../../os/BackDispatcher';
import {closeActionBoard} from './boardState';

export const useAssistant=create<{open:boolean;draft:string;editing:boolean}>(()=>({open:false,draft:'',editing:false}));
export function closeAssistant(){useAssistant.setState({open:false,editing:false});KeyboardService.hide();}
export function openAssistant(){
  closeActionBoard();
  LockScreenService.unlock();SystemShadeService.close();KeyboardService.hide();
  useAssistant.setState({open:true});
}
// Home/recents and App navigation dismiss this phone overlay just like back.
TaskManager.subscribe(()=>{if(useAssistant.getState().open)closeAssistant();});
BackDispatcher.register('n2a.assistant.dismiss',()=>{
  if(!useAssistant.getState().open)return false;
  closeAssistant();return true;
},600);
