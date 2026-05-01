import { Injectable } from '@angular/core';
import { initializeApp } from 'firebase/app';
import {
  addDoc,
  collection,
  getDocs,
  getFirestore,
  orderBy,
  query,
} from 'firebase/firestore';

import { environment } from '../../environments/environment';
import { Quadro } from '../models/quadro.model';

@Injectable({
  providedIn: 'root',
})
export class QuadrosService {
  private app = initializeApp(environment.firebaseConfig);
  private db = getFirestore(this.app);
  private quadrosRef = collection(this.db, 'quadros');

  async salvarQuadro(quadro: Quadro): Promise<void> {
    await addDoc(this.quadrosRef, {
      ...quadro,
      criadoEm: new Date().toISOString(),
    });
  }

  async listarQuadros(): Promise<Quadro[]> {
    const consulta = query(this.quadrosRef, orderBy('criadoEm', 'desc'));
    const snapshot = await getDocs(consulta);

    return snapshot.docs.map((doc) => {
      return {
        id: doc.id,
        ...doc.data(),
      } as Quadro;
    });
  }
}