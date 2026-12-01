export const NAVIGATION_DECLARATION = {
  app: 'ctrip',
  routes: [
    {
      "path": "/",
      "component": "HomePage",
      "params": {},
      "entryPoint": "home",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "携程首页"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.HomePage.base",
          "search": {},
          "description": "携程首页",
          "actions": []
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/messages",
      "component": "MessagesPage",
      "params": {},
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "消息"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.MessagesPage.base",
          "search": {},
          "description": "消息",
          "actions": []
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/explore",
      "component": "ExplorePage",
      "params": {},
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "探索"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.ExplorePage.base",
          "search": {},
          "description": "探索",
          "actions": []
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/trips",
      "component": "TripsPage",
      "params": {},
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "行程"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.TripsPage.base",
          "search": {},
          "description": "行程",
          "actions": []
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/me",
      "component": "MePage",
      "params": {},
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "我的"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.MePage.base",
          "search": {},
          "description": "我的",
          "actions": []
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/orders",
      "component": "OrdersPage",
      "params": {},
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "全部订单"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.OrdersPage.base",
          "search": {},
          "description": "全部订单",
          "actions": [
            {
              "id": "ctrip.orders.query",
              "label": "搜索订单",
              "behavior": "input",
              "paramsSchema": {
                "value": "string"
              }
            }
          ]
        },
        {
          "id": "ctrip.orders.flight",
          "search": {
            "type": "flight"
          },
          "description": "flight"
        },
        {
          "id": "ctrip.orders.hotel",
          "search": {
            "type": "hotel"
          },
          "description": "hotel"
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/orders/:orderId",
      "component": "OrderDetailPage",
      "params": {
        "orderId": "string"
      },
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "订单详情"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.OrderDetailPage.base",
          "search": {},
          "description": "订单详情",
          "actions": []
        },
        {
          "id": "ctrip.OrderDetailPage.confirm",
          "search": {
            "confirm": "*"
          },
          "description": "确认操作",
          "actions": [
            {
              "id": "ctrip.order.pay",
              "label": "确认模拟付款",
              "behavior": "submit"
            },
            {
              "id": "ctrip.order.cancel",
              "label": "确认取消订单",
              "behavior": "submit"
            },
            {
              "id": "ctrip.order.waiver",
              "label": "申请退改豁免",
              "behavior": "submit"
            },
            {
              "id": "ctrip.order.review",
              "label": "复核豁免结果",
              "behavior": "submit"
            }
          ]
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/flights",
      "component": "FlightsPage",
      "params": {},
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "机票"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.FlightsPage.base",
          "search": {},
          "description": "机票",
          "actions": [
            {
              "id": "ctrip.flight.order",
              "label": "选择机票订单",
              "behavior": "input",
              "paramsSchema": {
                "value": "string"
              }
            }
          ]
        },
        {
          "id": "ctrip.FlightsPage.confirm",
          "search": {
            "confirm": "*"
          },
          "description": "确认操作",
          "actions": [
            {
              "id": "ctrip.flight.submit",
              "label": "提交免费改签",
              "behavior": "submit"
            }
          ]
        }
      ],
      "queryParams": {}
    },
    {
      "path": "/hotels",
      "component": "HotelsPage",
      "params": {},
      "entryPoint": "none",
      "scrollContainers": [
        {
          "name": "main",
          "direction": "vertical",
          "description": "酒店"
        }
      ],
      "uiStates": [
        {
          "id": "ctrip.HotelsPage.base",
          "search": {},
          "description": "酒店",
          "actions": [
            {
              "id": "ctrip.hotel.dates",
              "label": "设置入住与离店日期",
              "behavior": "input",
              "paramsSchema": {
                "value": "string"
              }
            },
            {
              "id": "ctrip.hotel.guests",
              "label": "填写入住人",
              "behavior": "input",
              "paramsSchema": {
                "value": "string"
              }
            },
            {
              "id": "ctrip.hotel.search",
              "label": "查询酒店房态",
              "behavior": "submit"
            }
          ]
        },
        {
          "id": "ctrip.HotelsPage.confirm",
          "search": {
            "confirm": "*"
          },
          "description": "确认操作",
          "actions": [
            {
              "id": "ctrip.hotel.book",
              "label": "创建待付款酒店订单",
              "behavior": "submit"
            }
          ]
        }
      ],
      "queryParams": {}
    },
  ],
  transitions: [
    {
      "id": "orders.all",
      "from": "/orders",
      "to": "/orders",
      "search": {},
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "全部",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "orders.flights",
      "from": "/orders",
      "to": "/orders",
      "search": {
        "type": "flight"
      },
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "机票",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "orders.hotels",
      "from": "/orders",
      "to": "/orders",
      "search": {
        "type": "hotel"
      },
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "酒店",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "tab.home",
      "from": "*",
      "to": "/",
      "search": {},
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "首页",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "tab.messages",
      "from": "*",
      "to": "/messages",
      "search": {},
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "消息",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "tab.explore",
      "from": "*",
      "to": "/explore",
      "search": {},
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "探索",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "tab.trips",
      "from": "*",
      "to": "/trips",
      "search": {},
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "行程",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "tab.me",
      "from": "*",
      "to": "/me",
      "search": {},
      "searchParams": {},
      "mode": "replace",
      "params": {},
      "label": "我的",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "orders.open",
      "from": "*",
      "to": "/orders",
      "search": {},
      "searchParams": {},
      "mode": "push",
      "params": {},
      "label": "全部订单",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "flights.open",
      "from": "*",
      "to": "/flights",
      "search": {},
      "searchParams": {},
      "mode": "push",
      "params": {},
      "label": "机票",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "hotels.open",
      "from": "*",
      "to": "/hotels",
      "search": {},
      "searchParams": {},
      "mode": "push",
      "params": {},
      "label": "酒店",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "order.open",
      "from": "*",
      "to": "/orders/:orderId",
      "search": {},
      "searchParams": {},
      "mode": "push",
      "params": {
        "orderId": "string"
      },
      "label": "订单详情",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "flight.confirm",
      "from": "/flights",
      "to": "/flights",
      "search": {},
      "searchParams": {
        "confirm": "string"
      },
      "mode": "push",
      "params": {},
      "label": "确认操作",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "hotel.confirm",
      "from": "/hotels",
      "to": "/hotels",
      "search": {},
      "searchParams": {
        "confirm": "string"
      },
      "mode": "push",
      "params": {},
      "label": "确认操作",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
    {
      "id": "order.confirm",
      "from": "/orders/:orderId",
      "to": "/orders/:orderId",
      "search": {},
      "searchParams": {
        "confirm": "string"
      },
      "mode": "push",
      "params": {
        "orderId": "string"
      },
      "label": "确认操作",
      "ui": {
        "placement": "content",
        "gesture": "tap"
      }
    },
  ],
  capabilities: {historyBack: true},
} as const;
export type TransitionId = typeof NAVIGATION_DECLARATION.transitions[number]['id'];
