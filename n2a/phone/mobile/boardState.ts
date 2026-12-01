import {create} from 'zustand';
import {BackDispatcher} from '../../os/BackDispatcher';
import {KeyboardService} from '../../os/keyboard/KeyboardService';
import {LockScreenService} from '../../os/LockScreenService';
import {TaskManager} from '../../os/TaskManager';
import {SystemShadeService} from '../../os/SystemShadeService';

export const useActionBoard=create<{open:boolean;entry:'launcher'|'overlay'}>(()=>({open:false,entry:'launcher'}));
export function closeActionBoard(){if(useActionBoard.getState().open)KeyboardService.hide();useActionBoard.setState({open:false});}
export function openActionBoard(){
  const entry=LockScreenService.getState().locked||SystemShadeService.isOpen()?'overlay':'launcher';
  KeyboardService.hide();LockScreenService.unlock();
  if(!useActionBoard.getState().open)useActionBoard.setState({open:true,entry});
}
TaskManager.subscribe(closeActionBoard);
BackDispatcher.register('n2a.board.dismiss',()=>{
  if(!useActionBoard.getState().open)return false;
  if(KeyboardService.isVisible()){KeyboardService.hide();return true;}
  closeActionBoard();return true;
},900);
