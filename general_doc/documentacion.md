# Documentacion General — SA Proyecto Fase 1

Este archivo funciona como punto de entrada a la documentacion consolidada del repositorio.
Cada seccion enlaza a los documentos, diagramas y artefactos que se generaron a lo largo
del proyecto, describiendo que se trabajo y como esta organizado.

---

## Indice

1. [Introduccion](#introduccion)
2. [Integrantes](#integrantes)
3. [Requerimientos](#requerimientos)
4. [Casos de Uso](#casos-de-uso)
5. [Arquitectura](#arquitectura)
6. [Vista 4+1](#vista-41)
7. [Diagramas ER](#diagramas-er)
8. [Criterio](#criterio)
9. [Conclusion](#conclusion)

---

## Introduccion

El presente documento consolida la documentacion tecnica del proyecto de la asignatura
**Sistemas y Arquitectura (SA)**, correspondiente al primer ciclo del año 2026.

El sistema modelado es una plataforma de streaming de video que integra multiples
microservicios: autenticacion y perfiles de usuario, catalogo y calificaciones,
reproduccion e historial, suscripciones con tipos de cambio de divisa, y notificaciones.
Cada microservicio fue analizado de forma independiente, definiendo sus requerimientos
funcionales y no funcionales, casos de uso, diagramas de entidad-relacion, diagramas de
actividades y diagramas de secuencia, para luego integrarse bajo el modelo arquitectonico
4+1 vistas.

El objetivo de esta documentacion es servir como referencia completa del proceso de
analisis y diseno realizado por el equipo, evidenciando las decisiones arquitectonicas y
los artefactos producidos en cada etapa del proyecto.

---

## Integrantes

| Nombre                            | Carnet     |
|-----------------------------------|------------|
| Daniel Abraham Galvez Solorzano   | 202203361  |
| Jhonatan Josue Tzunun Yax         | 201900831  |
| Pablo Gerardo Schaart Calderon    | 201800915  |
| Engel Emilio Coc Raxjal           | 202200314  |
| Sergio Sebastian Sandoval Ruiz    | 202010298  |

---

## Requerimientos

Documentacion de requisitos funcionales y no funcionales por microservicio, junto con la
matriz de trazabilidad que vincula cada requisito con sus casos de uso correspondientes.

- [Requerimientos funcionales](requerimientos/requerimientos-funcionales.md)
- [Requerimientos no funcionales](requerimientos/requerimientos-no-funcionales.md)
- [Matriz de trazabilidad](requerimientos/matriz-trazabilidad.md)

---

## Casos de Uso

Diagramas y descripciones expandidas de los casos de uso por microservicio, partiendo del
core del negocio hasta la primera derivacion y los flujos especificos de cada servicio.

- [Core del negocio](casos-uso/core-del-negocio.md)
- [Auth Service — descripciones expandidas](casos-uso/auth_service/Descripciones_Casos_Uso_Auth_Perfiles.md)
- [Catalog & Rating Service — descripciones expandidas](casos-uso/catalog_rating_service/Descripciones_Casos_Uso_Catalogo_Resenias.md)
- [Playback & Notificacion Service — casos de uso expandidos](casos-uso/playback_notifiacion_service/CUN-04_CasosDeUso_Expandidos.md)
- [Subscription & FX Service — casos de uso](casos-uso/subscription_fx_service/S2_CasosUso_Subscription_FX.md)

---

## Arquitectura

Diagrama general de la arquitectura del sistema mostrando la integracion de todos los
microservicios y sus dependencias.

- [Diagrama de arquitectura general](arquitectura/ArquitecturaP1.png)

---

## Vista 4+1

Documentacion del modelo arquitectonico 4+1 vistas: analisis, decisiones arquitectonicas,
diagramas de secuencia y diagramas de actividades por microservicio.

- [Analisis 4+1](4+1/analisis.md)
- [Decisiones arquitectonicas](4+1/decisiones.arquitectonicas.md)
- [Diagrama 4+1 general](4+1/4+1.drawio.svg)

**Diagramas de secuencia:**

- [Diagrama de secuencia general](4+1/diagramas-secuencias/DIagrama%20de%20secuencia.png)
- [Secuencia catalogo — busqueda y detalle](4+1/diagramas-secuencias/Secuencia%20catalogo-Secuencia%20Catalogo%20Busqueda%20Detalle.png)
- [Secuencia calificar — busqueda y detalle](4+1/diagramas-secuencias/Secuencia%20Calificar-Secuencia%20Catalogo%20Busqueda%20Detalle.png)
- [Secuencia playback](4+1/diagramas-secuencias/Sucuencia-play-back.svg)
- [Secuencia reanudar reproduccion](4+1/diagramas-secuencias/Secuencia-reanudar.svg)
- [Secuencia envio de correo](4+1/diagramas-secuencias/Secuencia-envio-correo.svg)

**Diagramas de actividades:**

- [Actividades general](4+1/Diagrama_Actividades/Actividades%20General.drawio.png)
- [Actividades — microservicio catalogo y calificaciones](4+1/Diagrama_Actividades/actividad_microservicio_catalogo_calificaciones.png)
- [Actividades — microservicio historial de reproducciones](4+1/Diagrama_Actividades/actividad_microservicio_historials.drawio.png)
- [Actividades — microservicio suscripciones y FX](4+1/Diagrama_Actividades/actividad_microservicio_suscripciones_fx.drawio.png)

---

## Diagramas ER

Diagramas de entidad-relacion de la base de datos de cada microservicio.

- [ER Auth Service](diagramas_ER/ERAuth.png)
- [ER Catalog Service](diagramas_ER/ErCatalog.png)
- [ER Playback Service](diagramas_ER/playback.png)
- [ER Notificacion Service](diagramas_ER/ErNotificacion.png)
- [ER Subscription & FX Service](diagramas_ER/ERSub&Fx.png)

---


## Conclusion

A lo largo de este proyecto se documento de forma estructurada la arquitectura de una
plataforma de streaming basada en microservicios. Se definieron los requerimientos
funcionales y no funcionales de cada servicio, se modelaron los casos de uso desde el
core del negocio hasta los flujos expandidos por modulo, y se disenaron los esquemas de
base de datos para cada microservicio.

El modelo 4+1 permitio integrar las distintas perspectivas del sistema — logica, de
proceso, de desarrollo, fisica y de escenarios — proporcionando una vision completa y
coherente de la arquitectura. Las decisiones arquitectonicas quedaron registradas
explicitamente, facilitando la trazabilidad entre los requisitos, los casos de uso y el
diseno final.

El trabajo en equipo y la division modular de responsabilidades permitieron cubrir todos
los componentes del sistema de manera ordenada, obteniendo como resultado un conjunto de
artefactos que refleja fielmente el analisis y diseno realizado durante la fase 1 del
proyecto.
